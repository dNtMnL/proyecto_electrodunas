/**
 * @file crypto.helper.js
 * @description Utilidades criptográficas para hash y verificación de contraseñas.
 *              Usa PBKDF2-HMAC-SHA512 con salt individual por usuario.
 *              Módulo nativo node:crypto — sin dependencias externas.
 * @module utils/crypto.helper
 */

'use strict';

const crypto = require('node:crypto');
const { PBKDF2, SESSION, PASSWORD_POLICY } = require('../config/security');

// ─── Hash de contraseñas ──────────────────────────────────────────────────────

/**
 * Genera un hash seguro de la contraseña en texto plano.
 * Devuelve un objeto con `salt` y `hash` en hexadecimal para almacenar en BD.
 *
 * @param {string} plainPassword - Contraseña en texto plano
 * @returns {{ salt: string, hash: string }}
 * @throws {TypeError} Si plainPassword no es string no vacío
 */
function hashPassword(plainPassword) {
  if (typeof plainPassword !== 'string' || plainPassword.length === 0) {
    throw new TypeError('plainPassword debe ser un string no vacío');
  }

  const saltBytes  = crypto.randomBytes(PBKDF2.SALT_BYTES);
  const saltHex    = saltBytes.toString(PBKDF2.ENCODING);

  const hashBuffer = crypto.pbkdf2Sync(
    plainPassword,
    saltBytes,
    PBKDF2.ITERATIONS,
    PBKDF2.KEY_LENGTH,
    PBKDF2.DIGEST
  );

  return {
    salt: saltHex,
    hash: hashBuffer.toString(PBKDF2.ENCODING),
  };
}

/**
 * Verifica una contraseña en texto plano contra el salt y hash almacenados.
 * Usa comparación de tiempo constante (timingSafeEqual) para prevenir timing attacks.
 *
 * @param {string} plainPassword - Contraseña a verificar
 * @param {string} storedSalt    - Salt en hex almacenado en BD
 * @param {string} storedHash    - Hash en hex almacenado en BD
 * @returns {boolean}            - true si la contraseña es correcta
 */
function verifyPassword(plainPassword, storedSalt, storedHash) {
  if (
    typeof plainPassword !== 'string' ||
    typeof storedSalt    !== 'string' ||
    typeof storedHash    !== 'string'
  ) {
    return false;
  }

  try {
    const saltBytes    = Buffer.from(storedSalt, PBKDF2.ENCODING);
    const derivedHash  = crypto.pbkdf2Sync(
      plainPassword,
      saltBytes,
      PBKDF2.ITERATIONS,
      PBKDF2.KEY_LENGTH,
      PBKDF2.DIGEST
    );
    const storedBuffer = Buffer.from(storedHash, PBKDF2.ENCODING);

    // Ambos buffers deben tener la misma longitud para timingSafeEqual
    if (derivedHash.length !== storedBuffer.length) return false;

    return crypto.timingSafeEqual(derivedHash, storedBuffer);
  } catch {
    return false;
  }
}

// ─── Tokens de sesión ─────────────────────────────────────────────────────────

/**
 * Genera un token de sesión firmado con HMAC-SHA256.
 * Formato: base64url(payload).base64url(signature)
 *
 * @param {object} payload        - Datos a incluir en el token (no sensibles)
 * @param {string} secretKey      - Clave secreta del servidor
 * @returns {string}              - Token de sesión
 */
function generateToken(payload, secretKey) {
  if (!secretKey) throw new Error('secretKey es requerido para firmar tokens');

  const data      = JSON.stringify({ ...payload, iat: Date.now() });
  const dataB64   = Buffer.from(data).toString('base64url');
  const signature = crypto
    .createHmac(SESSION.ALGORITHM, secretKey)
    .update(dataB64)
    .digest('base64url');

  return `${dataB64}.${signature}`;
}

/**
 * Verifica y decodifica un token de sesión.
 *
 * @param {string} token     - Token recibido en la petición
 * @param {string} secretKey - Clave secreta del servidor
 * @returns {{ valid: boolean, payload?: object, error?: string }}
 */
function verifyToken(token, secretKey) {
  if (typeof token !== 'string' || !token.includes('.')) {
    return { valid: false, error: 'Formato de token inválido' };
  }

  try {
    const [dataB64, signature] = token.split('.');

    // Re-calcular firma esperada
    const expectedSig = crypto
      .createHmac(SESSION.ALGORITHM, secretKey)
      .update(dataB64)
      .digest('base64url');

    const sigBuffer      = Buffer.from(signature,    'base64url');
    const expectedBuffer = Buffer.from(expectedSig, 'base64url');

    if (sigBuffer.length !== expectedBuffer.length) {
      return { valid: false, error: 'Firma inválida' };
    }

    if (!crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
      return { valid: false, error: 'Firma inválida' };
    }

    const payload = JSON.parse(Buffer.from(dataB64, 'base64url').toString('utf8'));

    // Verificar expiración
    const expiresAt = payload.iat + SESSION.EXPIRES_IN * 1000;
    if (Date.now() > expiresAt) {
      return { valid: false, error: 'Token expirado' };
    }

    return { valid: true, payload };
  } catch (err) {
    return { valid: false, error: 'Token malformado' };
  }
}

// ─── Validación de política de contraseñas ────────────────────────────────────

/**
 * Valida que una contraseña cumpla la política definida en security.js.
 *
 * @param {string} password
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validatePasswordPolicy(password) {
  const errors = [];

  if (!password || password.length < PASSWORD_POLICY.MIN_LENGTH) {
    errors.push(`Mínimo ${PASSWORD_POLICY.MIN_LENGTH} caracteres`);
  }
  if (PASSWORD_POLICY.REQUIRE_UPPERCASE && !/[A-Z]/.test(password)) {
    errors.push('Debe contener al menos una letra mayúscula');
  }
  if (PASSWORD_POLICY.REQUIRE_NUMBER && !/[0-9]/.test(password)) {
    errors.push('Debe contener al menos un número');
  }
  if (
    PASSWORD_POLICY.REQUIRE_SPECIAL &&
    !new RegExp(`[${PASSWORD_POLICY.SPECIAL_CHARS.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')}]`).test(password)
  ) {
    errors.push('Debe contener al menos un carácter especial (!@#$%^&*...)');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Genera un ID único basado en timestamp + entropía aleatoria.
 * Útil para IDs de sesión, referencias de ticket, etc.
 * @returns {string} - Cadena hex de 32 caracteres
 */
function generateUniqueId() {
  const tsHex   = Date.now().toString(16).padStart(12, '0');
  const randHex = crypto.randomBytes(10).toString('hex');
  return `${tsHex}${randHex}`;
}

module.exports = {
  hashPassword,
  verifyPassword,
  generateToken,
  verifyToken,
  validatePasswordPolicy,
  generateUniqueId,
};
