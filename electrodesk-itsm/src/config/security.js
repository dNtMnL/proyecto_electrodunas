/**
 * @file security.js
 * @description Constantes y configuración del módulo criptográfico de ElectroDesk.
 *              Centraliza parámetros de PBKDF2 para que cualquier cambio futuro
 *              de política de seguridad se aplique en un único lugar.
 * @module config/security
 */

'use strict';

/**
 * Configuración PBKDF2-HMAC-SHA512.
 *
 * OWASP 2024 recomienda mínimo 210 000 iteraciones para SHA-512.
 * Se usa 250 000 para mayor margen de seguridad.
 *
 * @readonly
 */
const PBKDF2 = Object.freeze({
  /** Número de iteraciones de derivación */
  ITERATIONS: 250_000,
  /** Longitud de la clave derivada en bytes (512 bits) */
  KEY_LENGTH: 64,
  /** Algoritmo de digest */
  DIGEST: 'sha512',
  /** Longitud del salt aleatorio en bytes (128 bits) */
  SALT_BYTES: 16,
  /** Codificación de salida para hash y salt almacenados en BD */
  ENCODING: 'hex',
});

/**
 * Configuración del token de sesión JWT-like.
 * [SUPUESTO DE DISEÑO: implementación basada en HMAC-SHA256 sin librería externa]
 */
const SESSION = Object.freeze({
  /** Clave secreta para firma de tokens HMAC-SHA256 */
  SECRET: process.env.SESSION_SECRET || 'electrodesk-secret-key-2025-itil4-electrodunas-prod',
  /** Duración de sesión en segundos (8 horas = jornada laboral) */
  EXPIRES_IN: 8 * 60 * 60,
  /** Algoritmo de firma del token */
  ALGORITHM: 'sha256',
  /** Header del token en peticiones HTTP */
  HEADER_NAME: 'x-auth-token',
});

/**
 * Política de contraseñas.
 * [SUPUESTO DE DISEÑO: políticas mínimas recomendadas para entornos corporativos]
 */
const PASSWORD_POLICY = Object.freeze({
  MIN_LENGTH: 8,
  REQUIRE_UPPERCASE: true,
  REQUIRE_NUMBER: true,
  REQUIRE_SPECIAL: true,
  SPECIAL_CHARS: '!@#\$%^&*()_+-=[]{}|;\':",.<>?',
});

/**
 * Roles del sistema (coinciden exactamente con la tabla `roles` en SQLite).
 * @readonly
 */
const ROLES = Object.freeze({
  ADMIN:           'admin',
  AGENTE_N1:       'agente_n1',
  ESPECIALISTA_N2: 'especialista_n2',
  PROVEEDOR_N3:    'proveedor_n3',
  USUARIO:         'usuario',
});

/**
 * Mapa de permisos por rol.
 * Cada entrada lista las acciones autorizadas en la matriz ITIL 4.
 * @readonly
 */
const PERMISSIONS = Object.freeze({
  [ROLES.ADMIN]: [
    'ticket:read', 'ticket:create', 'ticket:update', 'ticket:delete',
    'ticket:assign', 'ticket:escalate', 'ticket:close',
    'sla:read', 'sla:configure',
    'kb:read', 'kb:write', 'kb:publish',
    'cmdb:read', 'cmdb:write',
    'rfc:read', 'rfc:create', 'rfc:approve', 'rfc:reject',
    'user:read', 'user:create', 'user:update', 'user:delete',
    'report:read', 'dashboard:read',
  ],
  [ROLES.AGENTE_N1]: [
    'ticket:read', 'ticket:create', 'ticket:update',
    'ticket:assign', 'ticket:escalate', 'ticket:close',
    'sla:read',
    'kb:read', 'kb:write',
    'cmdb:read',
    'rfc:read', 'rfc:create',
    'report:read', 'dashboard:read',
  ],
  [ROLES.ESPECIALISTA_N2]: [
    'ticket:read', 'ticket:update', 'ticket:escalate', 'ticket:close',
    'sla:read',
    'kb:read', 'kb:write',
    'cmdb:read',
    'rfc:read', 'rfc:create',
    'dashboard:read',
  ],
  [ROLES.PROVEEDOR_N3]: [
    'ticket:read', 'ticket:update', 'ticket:close',
    'sla:read',
    'kb:read',
    'cmdb:read',
    'dashboard:read',
  ],
  [ROLES.USUARIO]: [
    'ticket:read', 'ticket:create',
    'kb:read',
    'rfc:read', 'rfc:create',
    'dashboard:read',
  ],
});

module.exports = {
  PBKDF2,
  SESSION,
  PASSWORD_POLICY,
  ROLES,
  PERMISSIONS,
};
