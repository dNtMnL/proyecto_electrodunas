/**
 * @file error.middleware.js
 * @description Manejador centralizado de errores y excepciones operacionales.
 *              Garantiza respuestas JSON uniformes y códigos HTTP estandarizados.
 * @module middlewares/error.middleware
 */

'use strict';

/**
 * Clase personalizada para errores de aplicación controlados (operacionales).
 */
class AppError extends Error {
  /**
   * @param {string} message - Mensaje descriptivo
   * @param {number} [statusCode=400] - Código HTTP (400, 401, 403, 404, 409, 422, etc.)
   * @param {any}    [details=null] - Detalles adicionales de validación
   */
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Middleware central de manejo de errores.
 * Captura excepciones y genera una respuesta HTTP uniforme.
 *
 * @param {Error|AppError} err
 * @param {object} req
 * @param {object} res
 * @param {Function} next
 */
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || (err.status ? Number(err.status) : 500);
  const isDev = process.env.NODE_ENV === 'development';

  const response = {
    success: false,
    error: err.message || 'Error interno del servidor',
    code: statusCode,
  };

  if (err.details) {
    response.details = err.details;
  }

  // En desarrollo o debug se puede incluir el stack
  if (isDev && !err.isOperational) {
    response.stack = err.stack;
  }

  // Log de errores en consola si son no controlados (500)
  if (statusCode >= 500) {
    console.error(`[ERROR FATAL 500] ${req.method} ${req.url}:`, err);
  }

  if (res && typeof res.status === 'function') {
    return res.status(statusCode).json(response);
  } else if (res && typeof res.writeHead === 'function') {
    // Soporte para http.Server nativo de Node.js
    const payload = JSON.stringify(response);
    res.writeHead(statusCode, {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload),
    });
    return res.end(payload);
  }
}

/**
 * Middleware para rutas no encontradas (404 Not Found).
 *
 * @param {object} req
 * @param {object} res
 */
function notFoundHandler(req, res) {
  const message = `Recurso no encontrado: ${req.method} ${req.url}`;
  if (res && typeof res.status === 'function') {
    return res.status(404).json({
      success: false,
      error: message,
      code: 404,
    });
  } else if (res && typeof res.writeHead === 'function') {
    const payload = JSON.stringify({
      success: false,
      error: message,
      code: 404,
    });
    res.writeHead(404, {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload),
    });
    return res.end(payload);
  }
}

/**
 * Envoltorio para controladores asíncronos que redirige errores no capturados a next(err).
 *
 * @param {Function} fn
 * @returns {Function}
 */
function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = {
  AppError,
  errorHandler,
  notFoundHandler,
  asyncHandler,
};
