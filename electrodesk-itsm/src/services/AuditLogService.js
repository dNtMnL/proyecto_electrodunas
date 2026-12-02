/**
 * @file AuditLogService.js
 * @description Servicio de auditoría y trazabilidad inmutable para el ciclo de vida
 *              de los tickets de soporte en ElectroDesk ITSM (alineado a ITIL 4).
 *              Registra cada cambio de estado, asignación, escalamiento y pausa en `historial_ticket`.
 * @module services/AuditLogService
 */

'use strict';

const db = require('../config/database');

class AuditLogService {
  /**
   * Registra un evento de auditoría en la tabla inmutable `historial_ticket`.
   *
   * @param {object} params
   * @param {number} params.ticketId        - ID numérico del ticket
   * @param {number|null} [params.usuarioId] - ID del usuario que ejecuta la acción
   * @param {string} params.accion          - Acción ejecutada ('CREACION', 'ASIGNACION', 'CAMBIO_ESTADO', 'PAUSA_SLA', 'REANUDACION_SLA', 'ESCALAMIENTO', 'RESOLUCION', 'CIERRE', 'CANCELACION')
   * @param {string|null} [params.estadoAnterior] - Estado antes del evento
   * @param {string} params.estadoNuevo     - Estado resultante del ticket
   * @param {string} [params.comentario]    - Detalle o justificación de la acción
   * @returns {number|bigint} ID del registro de auditoría insertado
   */
  static logTicketEvent({
    ticketId,
    usuarioId = null,
    accion,
    estadoAnterior = null,
    estadoNuevo,
    comentario = '',
  }) {
    if (!ticketId) throw new Error('ticketId es obligatorio para registrar auditoría.');
    if (!accion) throw new Error('accion es obligatoria para registrar auditoría.');
    if (!estadoNuevo) throw new Error('estadoNuevo es obligatorio para registrar auditoría.');

    const sql = `
      INSERT INTO historial_ticket (
        ticket_id, usuario_id, accion, estado_anterior, estado_nuevo, comentario, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, datetime('now', 'localtime'));
    `;

    const res = db.run(sql, [
      ticketId,
      usuarioId,
      accion,
      estadoAnterior,
      estadoNuevo,
      comentario || '',
    ]);

    return res.lastInsertRowid;
  }

  /**
   * Obtiene la línea de tiempo completa e inmutable de un ticket por su ID.
   * Incluye los datos del usuario responsable de cada acción.
   *
   * @param {number} ticketId
   * @returns {object[]} Lista cronológica de eventos
   */
  static getTicketHistory(ticketId) {
    const sql = `
      SELECT h.id, h.ticket_id, h.usuario_id, h.accion,
             h.estado_anterior, h.estado_nuevo, h.comentario, h.created_at,
             u.username, u.nombre_completo AS usuario_nombre, u.rol AS usuario_rol,
             r.nombre AS usuario_rol_nombre
      FROM historial_ticket h
      LEFT JOIN usuarios u ON u.id = h.usuario_id
      LEFT JOIN roles r ON r.id = u.rol
      WHERE h.ticket_id = ?
      ORDER BY h.id ASC;
    `;

    return db.queryAll(sql, [ticketId]);
  }

  /**
   * Obtiene los eventos de auditoría más recientes en todo el sistema.
   * Útil para monitoreo gerencial y registro de actividad en tiempo real.
   *
   * @param {number} [limit=50]
   * @returns {object[]}
   */
  static getRecentAuditLogs(limit = 50) {
    const sql = `
      SELECT h.id, h.ticket_id, t.codigo AS ticket_codigo, t.titulo AS ticket_titulo,
             h.usuario_id, u.nombre_completo AS usuario_nombre, u.rol AS usuario_rol,
             h.accion, h.estado_anterior, h.estado_nuevo, h.comentario, h.created_at
      FROM historial_ticket h
      JOIN tickets t ON t.id = h.ticket_id
      LEFT JOIN usuarios u ON u.id = h.usuario_id
      ORDER BY h.id DESC
      LIMIT ?;
    `;

    return db.queryAll(sql, [Math.max(1, limit)]);
  }
}

module.exports = AuditLogService;
