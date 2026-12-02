/**
 * @file tickets.controller.js
 * @description Controlador para la gestión completa del ciclo de vida de tickets ITIL 4.
 * @module modules/tickets/tickets.controller
 */

'use strict';

const db = require('../../config/database');
const TicketWorkflowService = require('../../services/TicketWorkflowService');
const SlaEngineService = require('../../services/SlaEngineService');
const AuditLogService = require('../../services/AuditLogService');
const { AppError } = require('../../middlewares/error.middleware');

class TicketsController {
  /**
   * GET /api/tickets
   * Lista tickets con filtros opcionales (estado, prioridad, tipo, sede, search).
   */
  static async list(req, res) {
    const { estado, prioridad, tipo, sede, search, solicitante_id, asignado_a_id, nivel_escalamiento } = req.query || {};

    let sql = `
      SELECT t.id, t.codigo, t.titulo, t.descripcion, t.tipo, t.prioridad,
             t.estado, t.sede_incidente, t.es_zona_alejada, t.nivel_escalamiento,
             t.created_at, t.fecha_limite_resolucion, t.sla_pausado, t.segundos_pausados,
             t.fecha_resolucion, t.fecha_cierre, t.puntuacion_satisfaccion,
             t.solicitante_id, t.asignado_a_id,
             c.nombre AS categoria_nombre,
             sol.nombre_completo AS solicitante_nombre,
             asig.nombre_completo AS asignado_nombre
      FROM tickets t
      LEFT JOIN categorias c ON c.id = t.categoria_id
      LEFT JOIN usuarios sol ON sol.id = t.solicitante_id
      LEFT JOIN usuarios asig ON asig.id = t.asignado_a_id
      WHERE 1=1
    `;

    const params = [];

    if (estado) {
      sql += ' AND t.estado = ?';
      params.push(estado);
    }
    if (prioridad) {
      sql += ' AND t.prioridad = ?';
      params.push(prioridad);
    }
    if (tipo) {
      sql += ' AND t.tipo = ?';
      params.push(tipo.toUpperCase());
    }
    if (sede) {
      sql += ' AND t.sede_incidente LIKE ?';
      params.push(`%${sede}%`);
    }
    if (solicitante_id) {
      sql += ' AND t.solicitante_id = ?';
      params.push(parseInt(solicitante_id, 10));
    }
    if (asignado_a_id) {
      sql += ' AND t.asignado_a_id = ?';
      params.push(parseInt(asignado_a_id, 10));
    }
    if (nivel_escalamiento) {
      sql += ' AND (t.nivel_escalamiento LIKE ? OR t.nivel_escalamiento = ?)';
      const norm = TicketWorkflowService.normalizeLevel(nivel_escalamiento);
      params.push(`%${nivel_escalamiento}%`, norm);
    }
    if (search) {
      sql += ' AND (t.codigo LIKE ? OR t.titulo LIKE ? OR t.descripcion LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY t.id DESC;';

    const rawTickets = db.queryAll(sql, params);

    // Enriquecer cada ticket con su evaluación en tiempo real de SLA
    const tickets = rawTickets.map((t) => {
      const slaEval = SlaEngineService.evaluateTicketSla(t);
      return {
        ...t,
        sla_eval: slaEval,
      };
    });

    return res.status(200).json({
      success: true,
      count: tickets.length,
      data: tickets,
    });
  }

  /**
   * GET /api/tickets/:id
   * Obtiene el detalle exhaustivo del ticket, su historial inmutable y estado de SLA.
   */
  static async getById(req, res) {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) throw new AppError('ID de ticket inválido.', 400);

    const ticket = TicketWorkflowService.getTicketById(ticketId);
    if (!ticket) throw new AppError(`Ticket con ID ${ticketId} no encontrado.`, 404);

    const slaEval = SlaEngineService.evaluateTicketSla(ticket);
    const historial = AuditLogService.getTicketHistory(ticketId);

    return res.status(200).json({
      success: true,
      data: {
        ...ticket,
        sla_eval: slaEval,
        historial,
      },
    });
  }

  /**
   * POST /api/tickets
   * Crea un nuevo ticket calculando automáticamente prioridad, SLA y correlativo.
   */
  static async create(req, res) {
    const createdTicket = TicketWorkflowService.createTicket(req.body, req.user);
    return res.status(201).json({
      success: true,
      message: `Ticket ${createdTicket.codigo} creado exitosamente con prioridad ${createdTicket.prioridad}.`,
      data: createdTicket,
    });
  }

  /**
   * PATCH/POST /api/tickets/:id/status
   * Transiciona el estado del ticket aplicando congelamiento de SLA y auditoría.
   */
  static async updateStatus(req, res) {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) throw new AppError('ID de ticket inválido.', 400);

    const { estado, motivo, comentario } = req.body || {};
    if (!estado) throw new AppError('El campo estado es requerido.', 400);

    const updated = TicketWorkflowService.updateStatus(
      ticketId,
      estado,
      req.user,
      motivo || comentario || ''
    );

    return res.status(200).json({
      success: true,
      message: `Estado del ticket ${updated.codigo} actualizado a '${estado}'.`,
      data: updated,
    });
  }

  /**
   * POST /api/tickets/:id/assign
   * Asigna el ticket a un especialista o agente técnico.
   */
  static async assign(req, res) {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) throw new AppError('ID de ticket inválido.', 400);

    const { asignado_a_id } = req.body || {};
    if (!asignado_a_id) throw new AppError('El campo asignado_a_id es requerido.', 400);

    const ticket = TicketWorkflowService.getTicketById(ticketId);
    if (!ticket) throw new AppError(`Ticket con ID ${ticketId} no encontrado.`, 404);

    const assignedUser = db.queryOne(
      'SELECT id, nombre_completo, rol FROM usuarios WHERE id = ? AND activo = 1;',
      [asignado_a_id]
    );
    if (!assignedUser) throw new AppError(`El usuario ID ${asignado_a_id} no existe o está inactivo.`, 400);

    const nuevoEstado = ticket.estado === 'Nuevo' ? 'Asignado' : ticket.estado;

    db.run(
      `UPDATE tickets
       SET asignado_a_id = ?,
           estado = ?,
           updated_at = datetime('now', 'localtime')
       WHERE id = ?;`,
      [asignado_a_id, nuevoEstado, ticketId]
    );

    AuditLogService.logTicketEvent({
      ticketId,
      usuarioId: req.user ? req.user.id : null,
      accion: 'ASIGNACION',
      estadoAnterior: ticket.estado,
      estadoNuevo: nuevoEstado,
      comentario: `Asignado a: ${assignedUser.nombre_completo} (${assignedUser.rol}).`,
    });

    const updated = TicketWorkflowService.getTicketById(ticketId);
    return res.status(200).json({
      success: true,
      message: `Ticket asignado a ${assignedUser.nombre_completo}.`,
      data: updated,
    });
  }

  /**
   * POST /api/tickets/:id/escalate
   * Escala el ticket a Nivel 2 (Especialista) o Nivel 3 (Proveedor Externo).
   */
  static async escalate(req, res) {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) throw new AppError('ID de ticket inválido.', 400);

    const { nuevo_nivel, motivo, especialista_id, proveedor_externo } = req.body || {};
    if (!nuevo_nivel || !motivo) {
      throw new AppError('nuevo_nivel y motivo son requeridos para el escalamiento.', 400);
    }

    const updated = TicketWorkflowService.escalateTicket(
      ticketId,
      {
        nuevoNivel: nuevo_nivel,
        motivo,
        especialistaId: especialista_id,
        proveedorExterno: proveedor_externo,
      },
      req.user
    );

    return res.status(200).json({
      success: true,
      message: `Ticket escalado a ${nuevo_nivel}.`,
      data: updated,
    });
  }

  /**
   * POST /api/tickets/:id/resolve
   * Registra la solución técnica del ticket y calcula FCR.
   */
  static async resolve(req, res) {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) throw new AppError('ID de ticket inválido.', 400);

    const { solucion, kb_articulo_id, material_real_utilizado, hubo_falta_material } = req.body || {};
    if (!solucion) throw new AppError('La descripción de la solución aplicada es requerida.', 400);

    const updated = TicketWorkflowService.resolveTicket(
      ticketId,
      {
        solucion,
        kbArticuloId: kb_articulo_id,
        materialRealUtilizado: material_real_utilizado,
        huboFaltaMaterial: hubo_falta_material,
      },
      req.user
    );

    return res.status(200).json({
      success: true,
      message: `Ticket ${updated.codigo} resuelto técnicamente.`,
      data: updated,
    });
  }

  /**
   * POST /api/tickets/:id/close
   * Cierra definitivamente el ticket y registra la calificación de satisfacción CSAT.
   */
  static async close(req, res) {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) throw new AppError('ID de ticket inválido.', 400);

    const { puntuacion_satisfaccion, comentario_satisfaccion, csat_puntuacion, csat_comentario } = req.body || {};
    const csat = csat_puntuacion || puntuacion_satisfaccion;
    const comentario = csat_comentario || comentario_satisfaccion;

    const updated = TicketWorkflowService.closeTicket(
      ticketId,
      {
        csatPuntuacion: csat ? parseInt(csat, 10) : null,
        csatComentario: comentario || '',
      },
      req.user
    );

    return res.status(200).json({
      success: true,
      message: `Ticket ${updated.codigo} cerrado con éxito.`,
      data: updated,
    });
  }

  /**
   * GET /api/tickets/:id/history
   * Obtiene únicamente el historial inmutable de auditoría del ticket.
   */
  static async getHistory(req, res) {
    const ticketId = parseInt(req.params.id, 10);
    if (isNaN(ticketId)) throw new AppError('ID de ticket inválido.', 400);

    const historial = AuditLogService.getTicketHistory(ticketId);
    return res.status(200).json({
      success: true,
      count: historial.length,
      data: historial,
    });
  }
}

module.exports = TicketsController;
