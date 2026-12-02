/**
 * @file rfc.controller.js
 * @description Controlador de Solicitudes de Cambio (RFC) y Comité de Cambios Ligero (CAB).
 * @module modules/rfc/rfc.controller
 */

'use strict';

const db = require('../../config/database');
const { AppError } = require('../../middlewares/error.middleware');

const VALID_RFC_STATES = [
  'Pendiente CAB',
  'Aprobado CAB',
  'Rechazado',
  'Implementado',
  'Revertido',
  'Cerrado',
];

class RfcController {
  static async list(req, res) {
    const { estado } = req.query || {};

    let sql = `
      SELECT rfc.*,
             ci.nombre AS ci_nombre, ci.codigo_activo AS ci_codigo,
             sol.nombre_completo AS solicitante_nombre,
             resp.nombre_completo AS responsable_nombre,
             apr.nombre_completo AS aprobador_nombre
      FROM solicitudes_cambio_rfc rfc
      LEFT JOIN elementos_configuracion ci ON ci.id = rfc.ci_afectado_id
      LEFT JOIN usuarios sol ON sol.id = rfc.solicitante_id
      LEFT JOIN usuarios resp ON resp.id = rfc.responsable_id
      LEFT JOIN usuarios apr ON apr.id = rfc.aprobador_cab_id
      WHERE 1=1
    `;

    const params = [];
    if (estado) {
      sql += ' AND rfc.estado = ?';
      params.push(estado);
    }

    sql += ' ORDER BY rfc.id DESC;';
    const rfcs = db.queryAll(sql, params);

    return res.status(200).json({
      success: true,
      count: rfcs.length,
      data: rfcs,
    });
  }

  static async create(req, res) {
    const {
      titulo,
      descripcion,
      justificacion,
      ci_afectado_id,
      impacto,
      riesgo,
      prioridad,
      fecha_propuesta_inicio,
      fecha_propuesta_fin,
      plan_implementacion,
      plan_reversion,
      impacto_esperado,
      plan_retorno,
    } = req.body || {};

    const finalTitulo = (titulo || '').trim();
    const finalDesc = (descripcion || '').trim();
    const finalJust = (justificacion || impacto_esperado || '').trim();
    const finalPlanImp = (plan_implementacion || 'Pruebas en pre-producción y despliegue en ventana nocturna (23:00–03:00 h).').trim();
    const finalPlanRev = (plan_reversion || plan_retorno || 'Restauración inmediata de snapshot y backup SQL previo en < 25 min.').trim();

    if (!finalTitulo || !finalDesc) {
      throw new AppError('Título y descripción del cambio son requeridos.', 400);
    }

    const year = new Date().getFullYear();
    const countRow = db.queryOne('SELECT COUNT(*) AS total FROM solicitudes_cambio_rfc;');
    const nextNum = (countRow ? countRow.total : 0) + 1;
    const codigo = `RFC-${year}-${String(nextNum).padStart(3, '0')}`;

    const solicitanteId = req.user ? req.user.id : 1;

    const result = db.run(
      `INSERT INTO solicitudes_cambio_rfc (
        codigo, titulo, descripcion, justificacion, ci_afectado_id,
        solicitante_id, responsable_id, impacto, riesgo, prioridad, estado,
        fecha_propuesta_inicio, fecha_propuesta_fin,
        plan_implementacion, plan_reversion, resultado, created_at
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, 'Pendiente CAB',
        ?, ?,
        ?, ?, 'Pendiente de evaluación por el Comité de Cambios Ligero (CAB).', datetime('now', 'localtime')
      );`,
      [
        codigo,
        finalTitulo,
        finalDesc,
        finalJust,
        ci_afectado_id || null,
        solicitanteId,
        solicitanteId,
        impacto || 'Medio',
        riesgo || 'Medio',
        prioridad || 'Alta',
        fecha_propuesta_inicio || null,
        fecha_propuesta_fin || null,
        finalPlanImp,
        finalPlanRev,
      ]
    );

    const created = db.queryOne('SELECT * FROM solicitudes_cambio_rfc WHERE id = ?;', [result.lastInsertRowid]);

    return res.status(201).json({
      success: true,
      message: `Solicitud de cambio ${codigo} registrada y enviada a evaluación del Comité CAB.`,
      data: created,
    });
  }

  /**
   * PATCH /api/rfc/:id/status
   * Aprobación/rechazo por Comité CAB (solo admin) o actualización de implementación nocturna.
   */
  static async updateStatus(req, res) {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new AppError('ID de RFC inválido.', 400);

    const { estado, resultado } = req.body || {};
    if (!estado || !VALID_RFC_STATES.includes(estado)) {
      throw new AppError(`Estado de RFC inválido. Permitidos: ${VALID_RFC_STATES.join(', ')}.`, 400);
    }

    if ((estado === 'Aprobado CAB' || estado === 'Rechazado') && req.user && req.user.rol !== 'admin') {
      throw new AppError('Solo la Jefatura de TI (Comité CAB / Rol Administrador) puede aprobar o rechazar un RFC.', 403);
    }

    const existing = db.queryOne('SELECT * FROM solicitudes_cambio_rfc WHERE id = ?;', [id]);
    if (!existing) throw new AppError(`RFC ID ${id} no encontrado.`, 404);

    const aprobadorId = (estado === 'Aprobado CAB' || estado === 'Rechazado') && req.user
      ? req.user.id
      : existing.aprobador_cab_id;

    db.run(
      `UPDATE solicitudes_cambio_rfc
       SET estado = ?,
           aprobador_cab_id = ?,
           resultado = COALESCE(?, resultado)
       WHERE id = ?;`,
      [estado, aprobadorId, resultado || null, id]
    );

    const updated = db.queryOne('SELECT * FROM solicitudes_cambio_rfc WHERE id = ?;', [id]);
    return res.status(200).json({
      success: true,
      message: `RFC ${updated.codigo} actualizado a '${estado}'.`,
      data: updated,
    });
  }
}

module.exports = RfcController;
