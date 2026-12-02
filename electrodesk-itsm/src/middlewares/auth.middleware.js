/**
 * @file auth.middleware.js
 * @description Middleware de autenticación para ElectroDesk ITSM.
 *              Valida tokens de sesión HMAC-SHA256 y adjunta el contexto
 *              del usuario autenticado a `req.user`.
 * @module middlewares/auth.middleware
 */

'use strict';

const { SESSION } = require('../config/security');
const { verifyToken } = require('../utils/crypto.helper');
const db = require('../config/database');

/**
 * Extrae el token del request (header x-auth-token o Authorization: Bearer <token>)
 * @param {object} req - Objeto de petición HTTP
 * @returns {string|null}
 */
function extractToken(req) {
  const customHeader = req.headers ? req.headers[SESSION.HEADER_NAME] : null;
  if (customHeader) return customHeader.trim();

  const authHeader = req.headers ? req.headers['authorization'] : null;
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }

  return null;
}

/**
 * Middleware que exige autenticación válida.
 * Si el token es inválido o no existe, responde 401 Unauthorized.
 *
 * @param {object} req
 * @param {object} res
 * @param {Function} next
 */
function requireAuth(req, res, next) {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Acceso no autorizado: No se proporcionó token de autenticación.',
      code: 401,
    });
  }

  const result = verifyToken(token, SESSION.SECRET);
  if (!result.valid) {
    return res.status(401).json({
      success: false,
      error: `Acceso no autorizado: ${result.error || 'Token inválido o expirado'}.`,
      code: 401,
    });
  }

  // Cargar usuario fresco desde la base de datos para verificar que siga activo
  try {
    const user = db.queryOne(
      `SELECT u.id, u.username, u.nombre_completo, u.email, u.rol,
              u.grupo_especialidad, u.sede, u.activo,
              r.nombre AS rol_nombre, r.descripcion AS rol_descripcion
       FROM usuarios u
       JOIN roles r ON r.id = u.rol
       WHERE u.id = ? AND u.activo = 1;`,
      [result.payload.userId]
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'El usuario asociado al token no existe o ha sido desactivado.',
        code: 401,
      });
    }

    // Adjuntar usuario a la solicitud
    req.user = {
      id: user.id,
      username: user.username,
      nombre: user.nombre_completo,
      email: user.email,
      rol: user.rol, // id del rol: 'admin', 'agente_n1', etc.
      rolNombre: user.rol_nombre,
      grupoEspecialidad: user.grupo_especialidad,
      sede: user.sede,
    };

    if (typeof next === 'function') next();
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: 'Error interno al validar la sesión de usuario.',
      code: 500,
    });
  }
}

/**
 * Middleware de autenticación opcional.
 * Si hay token válido, puebla `req.user`; si no, permite continuar como anónimo.
 *
 * @param {object} req
 * @param {object} res
 * @param {Function} next
 */
function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    req.user = null;
    return typeof next === 'function' ? next() : null;
  }

  const result = verifyToken(token, SESSION.SECRET);
  if (result.valid) {
    try {
      const user = db.queryOne(
        `SELECT u.id, u.username, u.nombre_completo, u.email, u.rol,
                u.grupo_especialidad, u.sede, u.activo,
                r.nombre AS rol_nombre
         FROM usuarios u
         JOIN roles r ON r.id = u.rol
         WHERE u.id = ? AND u.activo = 1;`,
        [result.payload.userId]
      );
      if (user) {
        req.user = {
          id: user.id,
          username: user.username,
          nombre: user.nombre_completo,
          email: user.email,
          rol: user.rol,
          rolNombre: user.rol_nombre,
          grupoEspecialidad: user.grupo_especialidad,
          sede: user.sede,
        };
      }
    } catch {
      req.user = null;
    }
  }

  if (typeof next === 'function') next();
}

module.exports = {
  requireAuth,
  optionalAuth,
  extractToken,
};
