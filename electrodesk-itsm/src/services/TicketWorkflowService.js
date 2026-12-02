/**
 * @file TicketWorkflowService.js
 * @description Máquina de estados, matriz de prioridad ITIL 4, Checklist AT/BT (RF08)
 *              y orquestación del flujo de trabajo de tickets para Electro Dunas S.A.A.
 * @module services/TicketWorkflowService
 */

'use strict';

const db = require('../config/database');
const AuditLogService = require('./AuditLogService');
const SlaEngineService = require('./SlaEngineService');
const { AppError } = require('../middlewares/error.middleware');

const CATEGORIA_RED_ELECTRICA_ID = 1;
const MIN_CHECKLIST_ITEMS = 6;

class TicketWorkflowService {
  static calculatePriority({ impacto, urgencia, afectaSuministro = 0, clienteCritico = 0 }) {
    const imp = (impacto || 'Bajo').toLowerCase();
    const urg = (urgencia || 'Baja').toLowerCase();

    let priority = 'P4';

    if (imp === 'alto') {
      if (urg === 'alta') priority = 'P1';
      else if (urg === 'media') priority = 'P1';
      else priority = 'P2';
    } else if (imp === 'medio') {
      if (urg === 'alta') priority = 'P1';
      else if (urg === 'media') priority = 'P2';
      else priority = 'P3';
    } else {
      if (urg === 'alta') priority = 'P2';
      else if (urg === 'media') priority = 'P3';
      else priority = 'P4';
    }

    if (Number(afectaSuministro) === 1) {
      return 'P1';
    }

    if (Number(clienteCritico) === 1) {
      if (priority === 'P3' || priority === 'P4') {
        priority = 'P2';
      }
    }

    return priority;
  }

  static normalizeLevel(level) {
    const raw = (level || 'N1').trim();
    if (/nivel\s*3|^n3/i.test(raw)) return 'N3';
    if (/nivel\s*2|^n2/i.test(raw)) return 'N2';
    if (/nivel\s*0|^n0/i.test(raw)) return 'N0';
    return 'N1';
  }

  static normalizeState(estado) {
    if (!estado) return 'Nuevo';
    if (estado.trim() === 'En Progreso') return 'En Proceso';
    return estado.trim();
  }

  static generateTicketCode(tipo = 'INCIDENTE') {
    const prefix = tipo.toUpperCase() === 'SOLICITUD' ? 'REQ' : 'INC';
    const year = new Date().getFullYear();

    const last = db.queryOne(
      `SELECT codigo FROM tickets
       WHERE codigo LIKE ?
       ORDER BY id DESC
       LIMIT 1;`,
      [`${prefix}-${year}-%`]
    );

    let nextNumber = 1;
    if (last && last.codigo) {
      const parts = last.codigo.split('-');
      const num = parseInt(parts[2], 10);
      if (!isNaN(num)) nextNumber = num + 1;
    }

    return `${prefix}-${year}-${String(nextNumber).padStart(4, '0')}`;
  }

  static get ALLOWED_TRANSITIONS() {
    return {
      'Nuevo': ['Asignado', 'En Proceso', 'En Espera de Materiales', 'En Espera de Usuario', 'Resuelto', 'Cancelado'],
      'Asignado': ['En Proceso', 'En Espera de Materiales', 'En Espera de Usuario', 'Resuelto', 'Cancelado'],
      'En Proceso': ['En Espera de Materiales', 'En Espera de Usuario', 'Resuelto', 'Cancelado'],
      'En Espera de Materiales': ['En Proceso', 'Resuelto', 'Cancelado'],
      'En Espera de Usuario': ['En Proceso', 'Resuelto', 'Cancelado'],
      'Resuelto': ['Cerrado', 'En Proceso'],
      'Cerrado': ['En Proceso'],
      'Cancelado': [],
    };
  }

  static isValidTransition(estadoActual, nuevoEstado) {
    const from = this.normalizeState(estadoActual);
    const to = this.normalizeState(nuevoEstado);
    if (from === to) return true;
    const allowed = this.ALLOWED_TRANSITIONS[from] || [];
    return allowed.includes(to);
  }

  /**
   * Crea un nuevo ticket, calcula prioridad ITIL 4, calcula SLA hábil con buffer remoto
   * y valida/persiste el Checklist Obligatorio de Materiales AT/BT (RF08) para Red Eléctrica.
   */
  static createTicket(ticketData, userContext) {
    const tipo = (ticketData.tipo || 'INCIDENTE').toUpperCase();
    const categoriaId = parseInt(ticketData.categoria_id, 10);
    const checklist = ticketData.checklist_materiales || null;

    // Regla de Negocio RF08: Checklist obligatorio de materiales AT/BT para categoría Red Eléctrica (id=1)
    if (categoriaId === CATEGORIA_RED_ELECTRICA_ID) {
      if (!checklist || !Array.isArray(checklist.items) || checklist.items.length < MIN_CHECKLIST_ITEMS) {
        throw new AppError(
          `RF08: Los tickets de Red Eléctrica y Postes (AT/BT) requieren verificar los ${MIN_CHECKLIST_ITEMS} ítems obligatorios del Checklist de Materiales antes del despacho.`,
          400
        );
      }
      const tension = (checklist.tipo_tension || 'AT').toUpperCase();
      if (!['AT', 'BT'].includes(tension)) {
        throw new AppError("RF08: El tipo de tensión del checklist debe ser 'AT' o 'BT'.", 400);
      }
    }

    const codigo = this.generateTicketCode(tipo);

    const prioridad = this.calculatePriority({
      impacto: ticketData.impacto,
      urgencia: ticketData.urgencia,
      afectaSuministro: ticketData.afecta_suministro,
      clienteCritico: ticketData.cliente_critico,
    });

    const slaInfo = SlaEngineService.calculateInitialDeadlines({
      prioridad,
      tipoTicket: tipo,
      sedeIncidente: ticketData.sede_incidente,
    });

    const solicitanteId = userContext ? userContext.id : (ticketData.solicitante_id || 1);
    const nivelInicial = 'N1';
    const estadoInicial = ticketData.asignado_a_id ? 'Asignado' : 'Nuevo';

    const ticketId = db.transaction(({ run }) => {
      const res = run(
        `INSERT INTO tickets (
          codigo, titulo, descripcion, tipo, categoria_id, ci_id,
          solicitante_id, asignado_a_id, impacto, urgencia, prioridad,
          estado, es_zona_alejada, sede_incidente, nivel_escalamiento,
          fecha_limite_respuesta, fecha_limite_resolucion,
          sla_pausado, segundos_pausados, created_at, updated_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?,
          0, 0, datetime('now', 'localtime'), datetime('now', 'localtime')
        );`,
        [
          codigo,
          ticketData.titulo.trim(),
          ticketData.descripcion.trim(),
          tipo,
          categoriaId,
          ticketData.ci_id || null,
          solicitanteId,
          ticketData.asignado_a_id || null,
          ticketData.impacto,
          ticketData.urgencia,
          prioridad,
          estadoInicial,
          slaInfo.esZonaAlejada,
          ticketData.sede_incidente,
          nivelInicial,
          slaInfo.fechaLimiteRespuesta,
          slaInfo.fechaLimiteResolucion,
        ]
      );

      const newId = res.lastInsertRowid;

      // Persistir Checklist Obligatorio AT/BT (RF08) si corresponde
      if (checklist && Array.isArray(checklist.items) && checklist.items.length > 0) {
        const tension = (checklist.tipo_tension || 'AT').toUpperCase();
        run(
          `INSERT INTO checklist_materiales (
            ticket_id, tipo_tension, items_verificados_json, total_items, kit_contingencia_ok, kb_sugerido
          ) VALUES (?, ?, ?, ?, ?, ?);`,
          [
            newId,
            tension,
            JSON.stringify(checklist.items),
            checklist.items.length,
            checklist.kit_contingencia_ok ? 1 : 0,
            checklist.kb_sugerido || 'KB-RED-001',
          ]
        );
      }

      return newId;
    });

    AuditLogService.logTicketEvent({
      ticketId,
      usuarioId: solicitanteId,
      accion: 'CREACION',
      estadoAnterior: null,
      estadoNuevo: estadoInicial,
      comentario: `Ticket creado con prioridad ${prioridad} (SLA: ${slaInfo.tiempoResolucionHoras}h hábiles${slaInfo.esZonaAlejada ? ' + 24h buffer remoto' : ''})${checklist ? ` · Checklist ${checklist.tipo_tension || 'AT'} verificado (${checklist.items.length}/${MIN_CHECKLIST_ITEMS} ítems).` : '.'}`,
    });

    return this.getTicketById(ticketId);
  }

  static getTicketById(ticketId) {
    const sql = `
      SELECT t.*,
             c.nombre AS categoria_nombre, c.codigo AS categoria_codigo,
             ci.nombre AS ci_nombre, ci.codigo_activo AS ci_codigo,
             ci.codigo_barras AS ci_codigo_barras, ci.ubicacion AS ci_ubicacion, ci.criticidad AS ci_criticidad,
             sol.nombre_completo AS solicitante_nombre, sol.email AS solicitante_email, sol.sede AS solicitante_sede,
             asig.nombre_completo AS asignado_nombre, asig.email AS asignado_email, asig.rol AS asignado_rol,
             kb.codigo AS kb_codigo, kb.titulo AS kb_titulo
      FROM tickets t
      LEFT JOIN categorias c ON c.id = t.categoria_id
      LEFT JOIN elementos_configuracion ci ON ci.id = t.ci_id
      LEFT JOIN usuarios sol ON sol.id = t.solicitante_id
      LEFT JOIN usuarios asig ON asig.id = t.asignado_a_id
      LEFT JOIN articulos_conocimiento kb ON kb.id = t.kb_articulo_id
      WHERE t.id = ?;
    `;
    const ticket = db.queryOne(sql, [ticketId]);
    if (!ticket) return null;

    const checklistRow = db.queryOne(
      'SELECT * FROM checklist_materiales WHERE ticket_id = ?;',
      [ticketId]
    );
    if (checklistRow) {
      let items = [];
      try { items = JSON.parse(checklistRow.items_verificados_json || '[]'); } catch {}
      ticket.checklist = {
        ...checklistRow,
        items,
      };
    } else {
      ticket.checklist = null;
    }

    return ticket;
  }

  static updateStatus(ticketId, nuevoEstadoRaw, userContext, comentario = '') {
    const ticket = this.getTicketById(ticketId);
    if (!ticket) {
      throw new AppError(`El ticket con ID ${ticketId} no existe.`, 404);
    }

    const nuevoEstado = this.normalizeState(nuevoEstadoRaw);

    if (!this.isValidTransition(ticket.estado, nuevoEstado)) {
      throw new AppError(
        `Transición no permitida: No se puede cambiar de '${ticket.estado}' a '${nuevoEstado}'.`,
        400
      );
    }

    const slaUpdates = SlaEngineService.handleStateTransitionSla(ticket, nuevoEstado);

    const setClauses = ['estado = ?', "updated_at = datetime('now', 'localtime')"];
    const params = [nuevoEstado];

    for (const [col, val] of Object.entries(slaUpdates)) {
      setClauses.push(`${col} = ?`);
      params.push(val);
    }

    params.push(ticketId);
    db.run(`UPDATE tickets SET ${setClauses.join(', ')} WHERE id = ?;`, params);

    let accion = 'CAMBIO_ESTADO';
    if (nuevoEstado === 'En Espera de Materiales' || nuevoEstado === 'En Espera de Usuario') {
      accion = 'PAUSA_SLA';
    } else if (ticket.sla_pausado && !slaUpdates.sla_pausado) {
      accion = 'REANUDACION_SLA';
    } else if (nuevoEstado === 'Resuelto') {
      accion = 'RESOLUCION';
    } else if (nuevoEstado === 'Cerrado') {
      accion = 'CIERRE';
    } else if (nuevoEstado === 'Cancelado') {
      accion = 'CANCELACION';
    }

    AuditLogService.logTicketEvent({
      ticketId,
      usuarioId: userContext ? userContext.id : 1,
      accion,
      estadoAnterior: ticket.estado,
      estadoNuevo: nuevoEstado,
      comentario: comentario || `Estado actualizado a ${nuevoEstado}.`,
    });

    return this.getTicketById(ticketId);
  }

  static escalateTicket(ticketId, { nuevoNivel, motivo, especialistaId, proveedorExterno }, userContext) {
    const ticket = this.getTicketById(ticketId);
    if (!ticket) throw new AppError(`El ticket ${ticketId} no existe.`, 404);

    const normalizedLevel = this.normalizeLevel(nuevoNivel);

    db.run(
      `UPDATE tickets
       SET nivel_escalamiento = ?,
           motivo_escalamiento = ?,
           asignado_a_id = COALESCE(?, asignado_a_id),
           proveedor_escalado = ?,
           estado = 'En Proceso',
           fecha_primera_respuesta = COALESCE(fecha_primera_respuesta, datetime('now', 'localtime')),
           updated_at = datetime('now', 'localtime')
       WHERE id = ?;`,
      [
        normalizedLevel,
        motivo,
        especialistaId || null,
        proveedorExterno || null,
        ticketId,
      ]
    );

    AuditLogService.logTicketEvent({
      ticketId,
      usuarioId: userContext ? userContext.id : 1,
      accion: 'ESCALAMIENTO',
      estadoAnterior: ticket.nivel_escalamiento,
      estadoNuevo: normalizedLevel,
      comentario: `Escalado a ${normalizedLevel} (${nuevoNivel}). Motivo: ${motivo}${proveedorExterno ? ` · Proveedor: ${proveedorExterno}` : ''}`,
    });

    return this.getTicketById(ticketId);
  }

  static resolveTicket(ticketId, { solucion, kbArticuloId, materialRealUtilizado, huboFaltaMaterial }, userContext) {
    const ticket = this.getTicketById(ticketId);
    if (!ticket) throw new AppError(`El ticket ${ticketId} no existe.`, 404);

    const nivelNorm = this.normalizeLevel(ticket.nivel_escalamiento);
    const isFcr = (nivelNorm === 'N1' || nivelNorm === 'N0') ? 1 : 0;

    const slaUpdates = SlaEngineService.handleStateTransitionSla(ticket, 'Resuelto');

    db.run(
      `UPDATE tickets
       SET estado = 'Resuelto',
           solucion_aplicada = ?,
           kb_articulo_id = ?,
           material_real_utilizado = COALESCE(?, material_real_utilizado),
           hubo_falta_material = COALESCE(?, hubo_falta_material),
           resolucion_primer_contacto = ?,
           fecha_primera_respuesta = COALESCE(fecha_primera_respuesta, datetime('now', 'localtime')),
           fecha_resolucion = COALESCE(fecha_resolucion, datetime('now', 'localtime')),
           sla_pausado = ?,
           segundos_pausados = COALESCE(?, segundos_pausados),
           fecha_inicio_pausa = null,
           updated_at = datetime('now', 'localtime')
       WHERE id = ?;`,
      [
        solucion,
        kbArticuloId || null,
        materialRealUtilizado || null,
        huboFaltaMaterial !== undefined ? (huboFaltaMaterial ? 1 : 0) : null,
        isFcr,
        slaUpdates.sla_pausado || 0,
        slaUpdates.segundos_pausados !== undefined ? slaUpdates.segundos_pausados : (ticket.segundos_pausados || 0),
        ticketId,
      ]
    );

    if (kbArticuloId) {
      db.run(
        'UPDATE articulos_conocimiento SET veces_utilizado = veces_utilizado + 1 WHERE id = ?;',
        [kbArticuloId]
      );
    }

    AuditLogService.logTicketEvent({
      ticketId,
      usuarioId: userContext ? userContext.id : 1,
      accion: 'RESOLUCION',
      estadoAnterior: ticket.estado,
      estadoNuevo: 'Resuelto',
      comentario: `Resuelto: ${solucion}${materialRealUtilizado ? ` · Material usado: ${materialRealUtilizado}` : ''}${isFcr ? ' [FCR]' : ''}`,
    });

    return this.getTicketById(ticketId);
  }

  static closeTicket(ticketId, { csatPuntuacion, csatComentario }, userContext) {
    const ticket = this.getTicketById(ticketId);
    if (!ticket) throw new AppError(`El ticket ${ticketId} no existe.`, 404);

    db.run(
      `UPDATE tickets
       SET estado = 'Cerrado',
           puntuacion_satisfaccion = ?,
           comentario_satisfaccion = ?,
           fecha_resolucion = COALESCE(fecha_resolucion, datetime('now', 'localtime')),
           fecha_cierre = datetime('now', 'localtime'),
           updated_at = datetime('now', 'localtime')
       WHERE id = ?;`,
      [
        csatPuntuacion || null,
        csatComentario || null,
        ticketId,
      ]
    );

    AuditLogService.logTicketEvent({
      ticketId,
      usuarioId: userContext ? userContext.id : 1,
      accion: 'CIERRE',
      estadoAnterior: ticket.estado,
      estadoNuevo: 'Cerrado',
      comentario: `Ticket cerrado y validado por el solicitante.${csatPuntuacion ? ` Calificación CSAT: ${csatPuntuacion}/5 estrellas.` : ''}${csatComentario ? ` "${csatComentario}"` : ''}`,
    });

    return this.getTicketById(ticketId);
  }
}

module.exports = TicketWorkflowService;
