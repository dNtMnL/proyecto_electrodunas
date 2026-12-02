/**
 * @file auth.controller.js
 * @description Controlador de autenticación, tokens HMAC-SHA256 y cambio de perfil demostrativo.
 * @module modules/auth/auth.controller
 */

'use strict';

const db = require('../../config/database');
const { verifyPassword, generateToken } = require('../../utils/crypto.helper');
const { SESSION } = require('../../config/security');
const { AppError } = require('../../middlewares/error.middleware');

class AuthController {
  static async login(req, res) {
    const { username, password } = req.body || {};

    if (!username || !password) {
      throw new AppError('Usuario y contraseña son requeridos.', 400);
    }

    const user = db.queryOne(
      `SELECT u.id, u.username, u.nombre_completo, u.email, u.rol,
              u.password_hash, u.salt, u.grupo_especialidad, u.sede, u.activo,
              r.nombre AS rol_nombre, r.descripcion AS rol_descripcion
       FROM usuarios u
       JOIN roles r ON r.id = u.rol
       WHERE u.username = ? AND u.activo = 1;`,
      [username.trim()]
    );

    if (!user || !verifyPassword(password, user.salt, user.password_hash)) {
      throw new AppError('Credenciales incorrectas o usuario inactivo.', 401);
    }

    const token = generateToken({ userId: user.id, username: user.username, rol: user.rol }, SESSION.SECRET);

    return res.status(200).json({
      success: true,
      message: 'Inicio de sesión exitoso.',
      user: {
        id: user.id,
        username: user.username,
        nombre_completo: user.nombre_completo,
        email: user.email,
        rol: user.rol,
        rol_nombre: user.rol_nombre,
        grupo_especialidad: user.grupo_especialidad,
        sede: user.sede,
      },
      token,
    });
  }

  /**
   * POST /api/auth/demo-switch
   * Emite un token HMAC-SHA256 real para el perfil seleccionado en el simulador de sustentación.
   */
  static async demoSwitch(req, res) {
    const userId = parseInt(req.body?.user_id, 10);
    if (isNaN(userId)) {
      throw new AppError('Se requiere un user_id válido.', 400);
    }

    const user = db.queryOne(
      `SELECT u.id, u.username, u.nombre_completo, u.email, u.rol,
              u.grupo_especialidad, u.sede, u.activo,
              r.nombre AS rol_nombre
       FROM usuarios u
       JOIN roles r ON r.id = u.rol
       WHERE u.id = ? AND u.activo = 1;`,
      [userId]
    );

    if (!user) {
      throw new AppError('Perfil de usuario no encontrado o inactivo.', 404);
    }

    const token = generateToken({ userId: user.id, username: user.username, rol: user.rol }, SESSION.SECRET);

    return res.status(200).json({
      success: true,
      user,
      token,
    });
  }

  static async getProfile(req, res) {
    if (!req.user) {
      throw new AppError('No autenticado.', 401);
    }

    const user = db.queryOne(
      `SELECT u.id, u.username, u.nombre_completo, u.email, u.rol,
              u.grupo_especialidad, u.sede, u.activo,
              r.nombre AS rol_nombre, r.descripcion AS rol_descripcion
       FROM usuarios u
       JOIN roles r ON r.id = u.rol
       WHERE u.id = ?;`,
      [req.user.id]
    );

    if (!user) {
      throw new AppError('Usuario no encontrado.', 404);
    }

    return res.status(200).json({
      success: true,
      user,
    });
  }
}

module.exports = AuthController;
