/**
 * @file kb.controller.js
 * @description Controlador de la Base de Conocimiento (KEDB), Checklists y Asistente Virtual N0.
 * @module modules/kb/kb.controller
 */

'use strict';

const db = require('../../config/database');
const { AppError } = require('../../middlewares/error.middleware');

class KbController {
  static async list(req, res) {
    const { search, categoria_id } = req.query || {};

    let sql = `
      SELECT k.id, k.codigo, k.titulo, k.categoria_id, k.ci_afectado_id,
             k.sintomas, k.causa_raiz, k.solucion_paso_a_paso,
             k.lista_materiales_requeridos, k.habilitado_bot_n0,
             k.visitas, k.veces_utilizado, k.created_at,
             c.nombre AS categoria_nombre,
             u.nombre_completo AS autor_nombre
      FROM articulos_conocimiento k
      LEFT JOIN categorias c ON c.id = k.categoria_id
      LEFT JOIN usuarios u ON u.id = k.autor_id
      WHERE 1=1
    `;

    const params = [];

    if (categoria_id) {
      sql += ' AND k.categoria_id = ?';
      params.push(categoria_id);
    }
    if (search) {
      sql += ' AND (k.codigo LIKE ? OR k.titulo LIKE ? OR k.sintomas LIKE ? OR k.causa_raiz LIKE ? OR k.solucion_paso_a_paso LIKE ? OR k.lista_materiales_requeridos LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY k.veces_utilizado DESC, k.visitas DESC;';

    const articles = db.queryAll(sql, params);

    return res.status(200).json({
      success: true,
      count: articles.length,
      data: articles,
    });
  }

  /**
   * GET /api/kb/assistant?q=...
   * Asistente Virtual de Autoservicio Nivel 0 (propuesto en la entrevista con TI de Electro Dunas).
   */
  static async assistantQuery(req, res) {
    const q = (req.query?.q || '').trim().toLowerCase();
    const articles = db.queryAll(`
      SELECT k.*, c.nombre AS categoria_nombre
      FROM articulos_conocimiento k
      LEFT JOIN categorias c ON c.id = k.categoria_id
      WHERE k.habilitado_bot_n0 = 1;
    `);

    if (!q) {
      return res.status(200).json({
        success: true,
        answer: 'Hola, soy el Asistente Virtual N0 de ElectroDesk TI. Puedo ayudarte con restablecimiento de contraseñas, Checklist AT/BT de materiales, modo offline de la App de campo, errores de recibos o cortes programados.',
        matches: articles.slice(0, 3),
        suggestedAction: null,
      });
    }

    const tokens = q
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .split(/\s+/)
      .filter((t) => t.length >= 3);

    const scored = articles.map((a) => {
      const hay = `${a.codigo} ${a.titulo} ${a.sintomas} ${a.causa_raiz} ${a.solucion_paso_a_paso} ${a.lista_materiales_requeridos || ''}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 2;
      }
      if (/clave|contrase|password|bloque|acceso/.test(q) && a.codigo.includes('ACC')) score += 5;
      if (/material|aislador|poste|alta tension|baja tension|checklist|kit/.test(q) && a.codigo.includes('RED')) score += 5;
      if (/recibo|boleta|cobranza|pago|caja|ventanilla/.test(q) && a.codigo.includes('COB')) score += 5;
      if (/app|movil|offline|celular|tablet|campo|cobertura/.test(q) && a.codigo.includes('CAMPO')) score += 5;
      if (/corte|corriente|programado/.test(q) && a.codigo.includes('CORTE')) score += 5;
      return { article: a, score };
    })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    if (scored.length === 0) {
      return res.status(200).json({
        success: true,
        answer: 'No encontré una guía automática exacta en la Base de Conocimiento para tu consulta. Te recomiendo registrar un ticket en el Service Desk (SPOC) para que un agente N1 lo atienda bajo SLA.',
        matches: [],
        suggestedAction: 'CREATE_TICKET',
      });
    }

    const best = scored[0].article;
    db.run('UPDATE articulos_conocimiento SET visitas = visitas + 1 WHERE id = ?;', [best.id]);

    return res.status(200).json({
      success: true,
      answer: `Encontré el procedimiento oficial **${best.codigo} · ${best.titulo}**. Revisa los pasos y el kit sugerido abajo; si el inconveniente persiste, puedes generar un ticket formal con un clic.`,
      matches: scored.slice(0, 2).map((s) => s.article),
      suggestedAction: 'VIEW_OR_TICKET',
    });
  }

  static async getById(req, res) {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) throw new AppError('ID de artículo inválido.', 400);

    const article = db.queryOne(
      `SELECT k.*, c.nombre AS categoria_nombre, u.nombre_completo AS autor_nombre
       FROM articulos_conocimiento k
       LEFT JOIN categorias c ON c.id = k.categoria_id
       LEFT JOIN usuarios u ON u.id = k.autor_id
       WHERE k.id = ?;`,
      [id]
    );

    if (!article) throw new AppError(`Artículo con ID ${id} no encontrado.`, 404);

    db.run('UPDATE articulos_conocimiento SET visitas = visitas + 1 WHERE id = ?;', [id]);

    return res.status(200).json({
      success: true,
      data: { ...article, visitas: article.visitas + 1 },
    });
  }

  static async create(req, res) {
    const {
      titulo,
      categoria_id,
      ci_afectado_id,
      sintomas,
      causa_raiz,
      solucion_paso_a_paso,
      lista_materiales_requeridos,
      contenido,
      solucion,
      checklist_materiales,
    } = req.body || {};

    const finalTitulo = (titulo || '').trim();
    const finalSolucion = (solucion_paso_a_paso || solucion || contenido || '').trim();
    const finalChecklist = (lista_materiales_requeridos || checklist_materiales || '').trim();

    if (!finalTitulo || !finalSolucion) {
      throw new AppError('Título y solución paso a paso son obligatorios.', 400);
    }

    const countRow = db.queryOne('SELECT COUNT(*) AS total FROM articulos_conocimiento;');
    const nextNum = (countRow ? countRow.total : 0) + 1;
    const codigo = `KB-2026-${String(nextNum).padStart(3, '0')}`;
    const autorId = req.user ? req.user.id : 1;

    const result = db.run(
      `INSERT INTO articulos_conocimiento (
        codigo, titulo, categoria_id, ci_afectado_id, sintomas, causa_raiz,
        solucion_paso_a_paso, lista_materiales_requeridos, habilitado_bot_n0,
        autor_id, visitas, veces_utilizado, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?,
        ?, ?, 1,
        ?, 0, 0, datetime('now', 'localtime'), datetime('now', 'localtime')
      );`,
      [
        codigo,
        finalTitulo,
        categoria_id || 1,
        ci_afectado_id || null,
        sintomas || '',
        causa_raiz || '',
        finalSolucion,
        finalChecklist,
        autorId,
      ]
    );

    const created = db.queryOne('SELECT * FROM articulos_conocimiento WHERE id = ?;', [result.lastInsertRowid]);

    return res.status(201).json({
      success: true,
      message: `Artículo ${codigo} publicado en la Base de Conocimiento (KEDB).`,
      data: created,
    });
  }
}

module.exports = KbController;
