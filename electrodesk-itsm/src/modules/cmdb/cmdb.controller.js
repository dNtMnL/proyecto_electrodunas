/**
 * @file cmdb.controller.js
 * @description Controlador de la Base de Datos de Gestión de la Configuración (CMDB) con Código de Barras.
 * @module modules/cmdb/cmdb.controller
 */

'use strict';

const db = require('../../config/database');
const { AppError } = require('../../middlewares/error.middleware');

class CmdbController {
  static async list(req, res) {
    const { tipo, criticidad, ubicacion, search } = req.query || {};

    let sql = `
      SELECT ci.id, ci.codigo_activo, ci.codigo_barras, ci.nombre, ci.tipo, ci.descripcion,
             ci.ubicacion, ci.criticidad, ci.estado, ci.responsable_id,
             u.nombre_completo AS responsable_nombre,
             (SELECT COUNT(*) FROM tickets t WHERE t.ci_id = ci.id) AS tickets_asociados
      FROM elementos_configuracion ci
      LEFT JOIN usuarios u ON u.id = ci.responsable_id
      WHERE 1=1
    `;

    const params = [];

    if (tipo) {
      sql += ' AND ci.tipo = ?';
      params.push(tipo);
    }
    if (criticidad) {
      sql += ' AND ci.criticidad = ?';
      params.push(criticidad);
    }
    if (ubicacion) {
      sql += ' AND ci.ubicacion LIKE ?';
      params.push(`%${ubicacion}%`);
    }
    if (search) {
      sql += ' AND (ci.codigo_activo LIKE ? OR ci.codigo_barras LIKE ? OR ci.nombre LIKE ? OR ci.descripcion LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY ci.id ASC;';

    const items = db.queryAll(sql, params);

    return res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  }

  static async getById(req, res) {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new AppError('ID de CI inválido.', 400);

    const item = db.queryOne(
      `SELECT ci.*, u.nombre_completo AS responsable_nombre, u.email AS responsable_email
       FROM elementos_configuracion ci
       LEFT JOIN usuarios u ON u.id = ci.responsable_id
       WHERE ci.id = ?;`,
      [id]
    );

    if (!item) throw new AppError(`Elemento de Configuración con ID ${id} no encontrado.`, 404);

    const tickets = db.queryAll(
      `SELECT id, codigo, titulo, prioridad, estado, created_at
       FROM tickets WHERE ci_id = ? ORDER BY id DESC LIMIT 10;`,
      [id]
    );

    return res.status(200).json({
      success: true,
      data: { ...item, tickets },
    });
  }

  static async create(req, res) {
    const {
      codigo_activo,
      codigo_barras,
      nombre,
      tipo,
      descripcion,
      ubicacion,
      criticidad,
      responsable_id,
    } = req.body || {};

    if (!codigo_activo || !nombre || !tipo || !ubicacion) {
      throw new AppError('Código de activo, nombre, tipo y ubicación son obligatorios.', 400);
    }

    const barcode = (codigo_barras || '').trim() || `77501920${String(Math.floor(1000 + Math.random() * 9000))}`;

    const result = db.run(
      `INSERT INTO elementos_configuracion (
        codigo_activo, codigo_barras, nombre, tipo, descripcion, ubicacion, responsable_id, criticidad, estado
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Operativo');`,
      [
        codigo_activo.trim().toUpperCase(),
        barcode,
        nombre.trim(),
        tipo,
        (descripcion || '').trim(),
        ubicacion.trim(),
        responsable_id || (req.user ? req.user.id : 3),
        criticidad || 'Media',
      ]
    );

    const created = db.queryOne('SELECT * FROM elementos_configuracion WHERE id = ?;', [result.lastInsertRowid]);
    return res.status(201).json({
      success: true,
      message: `Activo ${created.codigo_activo} registrado en CMDB (Código de Barras: ${created.codigo_barras}).`,
      data: created,
    });
  }
}

module.exports = CmdbController;
