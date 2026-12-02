/**
 * @file problems.controller.js
 * @description Controlador de Gestión de Problemas y Análisis de Causa Raíz (RF11: 5 Porqués e Ishikawa).
 * @module modules/problems/problems.controller
 */

'use strict';

const db = require('../../config/database');
const { AppError } = require('../../middlewares/error.middleware');

const VALID_PROBLEM_STATES = [
  'Investigación',
  'Causa Raíz Identificada',
  'Error Conocido',
  'Resuelto',
  'Cerrado',
];

class ProblemsController {
  static async list(req, res) {
    const { estado } = req.query || {};
    let sql = `
      SELECT p.*,
             c.nombre AS categoria_nombre,
             ci.codigo_activo AS ci_codigo, ci.nombre AS ci_nombre,
             u.nombre_completo AS responsable_nombre,
             kb.codigo AS kb_codigo, kb.titulo AS kb_titulo
      FROM problemas_rca p
      LEFT JOIN categorias c ON c.id = p.categoria_id
      LEFT JOIN elementos_configuracion ci ON ci.id = p.ci_afectado_id
      LEFT JOIN usuarios u ON u.id = p.responsable_id
      LEFT JOIN articulos_conocimiento kb ON kb.id = p.kb_articulo_id
      WHERE 1=1
    `;
    const params = [];
    if (estado) {
      sql += ' AND p.estado = ?';
      params.push(estado);
    }
    sql += ' ORDER BY p.id DESC;';

    const rows = db.queryAll(sql, params).map((p) => {
      let cincoPorques = [];
      try { cincoPorques = JSON.parse(p.cinco_porques_json || '[]'); } catch {}
      return { ...p, cinco_porques: cincoPorques };
    });

    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
    });
  }

  static async create(req, res) {
    const {
      titulo,
      descripcion,
      categoria_id,
      ci_afectado_id,
      prioridad,
      incidentes_vinculados,
      cinco_porques,
      causa_raiz_ishikawa,
      workaround_kedb,
      accion_definitiva,
      kb_articulo_id,
    } = req.body || {};

    if (!titulo || !descripcion || !causa_raiz_ishikawa) {
      throw new AppError('Título, descripción y causa raíz Ishikawa son obligatorios.', 400);
    }

    const porquesArr = Array.isArray(cinco_porques)
      ? cinco_porques.filter((s) => String(s).trim())
      : String(cinco_porques || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);

    if (porquesArr.length === 0) {
      throw new AppError('Debe documentar al menos un nivel del análisis de 5 Porqués.', 400);
    }

    const year = new Date().getFullYear();
    const countRow = db.queryOne('SELECT COUNT(*) AS total FROM problemas_rca;');
    const nextNum = (countRow ? countRow.total : 0) + 1;
    const codigo = `PRB-${year}-${String(nextNum).padStart(3, '0')}`;
    const responsableId = req.user ? req.user.id : 4;

    const result = db.run(
      `INSERT INTO problemas_rca (
        codigo, titulo, descripcion, categoria_id, ci_afectado_id, responsable_id,
        estado, prioridad, incidentes_vinculados, cinco_porques_json, causa_raiz_ishikawa,
        workaround_kedb, accion_definitiva, kb_articulo_id, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?,
        'Investigación', ?, ?, ?, ?,
        ?, ?, ?, datetime('now', 'localtime'), datetime('now', 'localtime')
      );`,
      [
        codigo,
        titulo.trim(),
        descripcion.trim(),
        categoria_id || 1,
        ci_afectado_id || null,
        responsableId,
        prioridad || 'Alta',
        parseInt(incidentes_vinculados, 10) || 3,
        JSON.stringify(porquesArr),
        causa_raiz_ishikawa.trim(),
        workaround_kedb || '',
        accion_definitiva || '',
        kb_articulo_id || null,
      ]
    );

    const created = db.queryOne('SELECT * FROM problemas_rca WHERE id = ?;', [result.lastInsertRowid]);
    return res.status(201).json({
      success: true,
      message: `Problema ${codigo} registrado con análisis de causa raíz (RCA).`,
      data: { ...created, cinco_porques: porquesArr },
    });
  }

  static async updateStatus(req, res) {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new AppError('ID de problema inválido.', 400);

    const { estado, workaround_kedb, accion_definitiva } = req.body || {};
    if (!estado || !VALID_PROBLEM_STATES.includes(estado)) {
      throw new AppError(`Estado inválido. Valores permitidos: ${VALID_PROBLEM_STATES.join(', ')}.`, 400);
    }

    const existing = db.queryOne('SELECT * FROM problemas_rca WHERE id = ?;', [id]);
    if (!existing) throw new AppError(`Problema ID ${id} no encontrado.`, 404);

    db.run(
      `UPDATE problemas_rca
       SET estado = ?,
           workaround_kedb = COALESCE(?, workaround_kedb),
           accion_definitiva = COALESCE(?, accion_definitiva),
           updated_at = datetime('now', 'localtime')
       WHERE id = ?;`,
      [estado, workaround_kedb || null, accion_definitiva || null, id]
    );

    const updated = db.queryOne('SELECT * FROM problemas_rca WHERE id = ?;', [id]);
    return res.status(200).json({
      success: true,
      message: `Problema ${updated.codigo} actualizado a '${estado}'.`,
      data: updated,
    });
  }
}

module.exports = ProblemsController;
