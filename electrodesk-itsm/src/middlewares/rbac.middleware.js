/**
 * @file rbac.middleware.js
 * @description Middleware de Control de Acceso Basado en Roles (RBAC) y Permisos.
 *              Valida que el usuario autenticado (`req.user`) cuente con los roles
 *              o permisos requeridos para acceder a la ruta solicitada.
 * @module middlewares/rbac.middleware
 */

'use strict';

const { PERMISSIONS, ROLES } = require('../config/security');

/**
 * Jerarquía numérica de acceso por rol (1 a 4).
 */
const ROLE_HIERARCHY = Object.freeze({
  [ROLES.ADMIN]: 4,
  [ROLES.ESPECIALISTA_N2]: 3,
  [ROLES.PROVEEDOR_N3]: 3,
  [ROLES.AGENTE_N1]: 2,
  [ROLES.USUARIO]: 1,
});

/**
 * Middleware que autoriza la petición únicamente si el rol del usuario
 * coincide con alguno de los roles permitidos (por ID o por nombre).
 *
 * @param {...string} allowedRoles - Nombres o IDs de roles permitidos (ej. 'admin', 'agente_n1', 'Administrador')
 * @returns {Function} Express middleware (req, res, next)
 */
function requireRole(...allowedRoles) {
  return function (req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Acceso denegado: Se requiere autenticación previa.',
        code: 401,
      });
    }

    const userRoleId = (req.user.rol || '').toLowerCase();
    const userRoleName = (req.user.rolNombre || '').toLowerCase();

    const hasRole = allowedRoles.some((role) => {
      const target = role.toLowerCase();
      return target === userRoleId || target === userRoleName;
    });

    if (!hasRole) {
      return res.status(403).json({
        success: false,
        error: `Acceso restringido: Se requiere uno de los roles [${allowedRoles.join(', ')}]. Tu rol actual es '${req.user.rolNombre || req.user.rol}'.`,
        code: 403,
      });
    }

    if (typeof next === 'function') next();
  };
}

/**
 * Middleware que autoriza la petición basándose en la matriz de permisos.
 *
 * @param {string} permission - Clave de permiso (ej. 'ticket:escalate', 'rfc:approve')
 * @returns {Function} Express middleware (req, res, next)
 */
function requirePermission(permission) {
  return function (req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Acceso denegado: Se requiere autenticación previa.',
        code: 401,
      });
    }

    const userRole = req.user.rol; // 'admin', 'agente_n1', etc.
    const rolePermissions = PERMISSIONS[userRole] || [];

    if (!rolePermissions.includes(permission)) {
      return res.status(403).json({
        success: false,
        error: `Permiso insuficiente: Se requiere el permiso '${permission}'.`,
        code: 403,
      });
    }

    if (typeof next === 'function') next();
  };
}

/**
 * Middleware que verifica un nivel de acceso jerárquico mínimo (1 a 4).
 *
 * @param {number} minLevel - Nivel numérico mínimo requerido
 * @returns {Function} Express middleware (req, res, next)
 */
function requireMinLevel(minLevel) {
  return function (req, res, next) {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Acceso denegado: Se requiere autenticación previa.',
        code: 401,
      });
    }

    const userLevel = ROLE_HIERARCHY[req.user.rol] || 1;

    if (userLevel < minLevel) {
      return res.status(403).json({
        success: false,
        error: `Nivel de acceso insuficiente: Se requiere nivel ${minLevel} o superior. Tu nivel actual es ${userLevel}.`,
        code: 403,
      });
    }

    if (typeof next === 'function') next();
  };
}

module.exports = {
  requireRole,
  requirePermission,
  requireMinLevel,
};
