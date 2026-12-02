/**
 * @file common.controller.js
 * @description Controlador de catálogos y Administración TI: Usuarios, Categorías y Políticas de SLA.
 * @module modules/common/common.controller
 */

'use strict';

const db = require('../../config/database');
const { hashPassword } = require('../../utils/crypto.helper');
const { AppError } = require('../../middlewares/error.middleware');

class CommonController {
  static async getUsers(req, res) {
    const { rol, especialidad, sede, include_inactive } = req.query || {};

    let sql = `
      SELECT u.id, u.username, u.nombre_completo, u.email, u.telefono,
             u.rol, r.nombre AS rol_nombre, u.grupo_especialidad, u.sede, u.activo
      FROM usuarios u
      LEFT JOIN roles r ON r.id = u.rol
      WHERE 1=1
    `;
    const params = [];

    if (!include_inactive) {
      sql += ' AND u.activo = 1';
    }
    if (rol) {
      sql += ' AND u.rol = ?';
      params.push(rol);
    }
    if (especialidad) {
      sql += ' AND u.grupo_especialidad = ?';
      params.push(especialidad);
    }
    if (sede) {
      sql += ' AND u.sede LIKE ?';
      params.push(`%${sede}%`);
    }

    sql += ' ORDER BY u.id ASC;';
    const users = db.queryAll(sql, params);

    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  }

  static async createUser(req, res) {
    const { username, password, nombre_completo, email, telefono, rol, grupo_especialidad, sede } = req.body || {};
    if (!username || !nombre_completo || !email || !rol) {
      throw new AppError('Username, nombre completo, email y rol son obligatorios.', 400);
    }

    const { hash, salt } = hashPassword(password || 'Password123!');
    const result = db.run(
      `INSERT INTO usuarios (username, password_hash, salt, nombre_completo, email, telefono, rol, grupo_especialidad, sede, activo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1);`,
      [
        username.trim().toLowerCase(),
        hash,
        salt,
        nombre_completo.trim(),
        email.trim().toLowerCase(),
        telefono || '',
        rol,
        grupo_especialidad || 'General',
        sede || 'Sede Central Ica',
      ]
    );

    const created = db.queryOne(
      'SELECT id, username, nombre_completo, email, rol, grupo_especialidad, sede, activo FROM usuarios WHERE id = ?;',
      [result.lastInsertRowid]
    );

    return res.status(201).json({
      success: true,
      message: `Usuario '${created.username}' creado bajo el rol '${created.rol}'.`,
      data: created,
    });
  }

  static async toggleUserActive(req, res) {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new AppError('ID de usuario inválido.', 400);
    if (id === 1) throw new AppError('No se puede desactivar la cuenta principal de Administración TI.', 400);

    const existing = db.queryOne('SELECT id, username, activo FROM usuarios WHERE id = ?;', [id]);
    if (!existing) throw new AppError('Usuario no encontrado.', 404);

    const nuevoEstado = existing.activo === 1 ? 0 : 1;
    db.run('UPDATE usuarios SET activo = ? WHERE id = ?;', [nuevoEstado, id]);

    return res.status(200).json({
      success: true,
      message: `Usuario '${existing.username}' ${nuevoEstado === 1 ? 'reactivado' : 'revocado / desactivado (Gestión de Accesos)'}.`,
      data: { id, activo: nuevoEstado },
    });
  }

  static async getCategories(req, res) {
    const { tipo } = req.query || {};

    let sql = 'SELECT * FROM categorias WHERE 1=1';
    const params = [];

    if (tipo) {
      sql += ' AND (tipo = ? OR tipo = "AMBOS")';
      params.push(tipo.toUpperCase());
    }

    sql += ' ORDER BY id ASC;';
    const categories = db.queryAll(sql, params);

    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  }

  static async createCategory(req, res) {
    const { codigo, nombre, tipo, descripcion } = req.body || {};
    if (!codigo || !nombre || !tipo) {
      throw new AppError('Código, nombre y tipo de categoría son obligatorios.', 400);
    }

    const result = db.run(
      'INSERT INTO categorias (codigo, nombre, tipo, descripcion) VALUES (?, ?, ?, ?);',
      [codigo.trim().toUpperCase(), nombre.trim(), tipo.toUpperCase(), (descripcion || '').trim()]
    );

    const created = db.queryOne('SELECT * FROM categorias WHERE id = ?;', [result.lastInsertRowid]);
    return res.status(201).json({
      success: true,
      message: `Categoría '${created.nombre}' agregada al catálogo de servicios.`,
      data: created,
    });
  }

  static async getSlaRules(req, res) {
    const rules = db.queryAll('SELECT * FROM configuracion_sla ORDER BY id ASC;');
    return res.status(200).json({
      success: true,
      count: rules.length,
      data: rules,
    });
  }

  static async updateSlaRule(req, res) {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new AppError('ID de regla SLA inválido.', 400);

    const { tiempo_respuesta_horas, tiempo_resolucion_horas, buffer_zona_alejada_horas } = req.body || {};
    const existing = db.queryOne('SELECT * FROM configuracion_sla WHERE id = ?;', [id]);
    if (!existing) throw new AppError('Regla SLA no encontrada.', 404);

    const respH = Number(tiempo_respuesta_horas);
    const resolH = Number(tiempo_resolucion_horas);
    const bufH = Number(buffer_zona_alejada_horas);

    if (isNaN(respH) || respH <= 0 || isNaN(resolH) || resolH <= 0 || isNaN(bufH) || bufH < 0) {
      throw new AppError('Los tiempos de respuesta, resolución y buffer deben ser números válidos.', 400);
    }

    db.run(
      `UPDATE configuracion_sla
       SET tiempo_respuesta_horas = ?, tiempo_resolucion_horas = ?, buffer_zona_alejada_horas = ?
       WHERE id = ?;`,
      [respH, resolH, bufH, id]
    );

    const updated = db.queryOne('SELECT * FROM configuracion_sla WHERE id = ?;', [id]);
    return res.status(200).json({
      success: true,
      message: `Política SLA ${updated.prioridad} (${updated.tipo_ticket}) actualizada.`,
      data: updated,
    });
  }
}

module.exports = CommonController;
