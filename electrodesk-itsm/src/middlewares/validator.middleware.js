/**
 * @file validator.middleware.js
 * @description Validador ligero y declarativo de esquemas para payloads de peticiones HTTP.
 *              No requiere dependencias externas, asegurando máxima portabilidad y rendimiento.
 * @module middlewares/validator.middleware
 */

'use strict';

const { AppError } = require('./error.middleware');

/**
 * Valida un objeto de datos contra una definición de esquema.
 * Devuelve una lista de errores encontrados.
 *
 * @param {object} data - Datos a validar (ej. req.body)
 * @param {object} schema - Definición de reglas por campo
 * @returns {string[]} Lista de mensajes de error de validación
 */
function validateObject(data, schema) {
  const errors = [];
  data = data || {};

  for (const [field, rules] of Object.entries(schema)) {
    const value = data[field];
    const exists = value !== undefined && value !== null && value !== '';

    // 1. Campo requerido
    if (rules.required && !exists) {
      errors.push(`El campo '${field}' es obligatorio.`);
      continue;
    }

    if (!exists) continue; // Si es opcional y no viene, no validamos el resto

    // 2. Validación de tipo
    if (rules.type) {
      if (rules.type === 'string' && typeof value !== 'string') {
        errors.push(`El campo '${field}' debe ser una cadena de texto.`);
      } else if (rules.type === 'number' && (typeof value !== 'number' || isNaN(value))) {
        errors.push(`El campo '${field}' debe ser un valor numérico.`);
      } else if (rules.type === 'integer' && (!Number.isInteger(Number(value)))) {
        errors.push(`El campo '${field}' debe ser un número entero.`);
      } else if (rules.type === 'boolean' && typeof value !== 'boolean') {
        errors.push(`El campo '${field}' debe ser un valor booleano.`);
      } else if (rules.type === 'array' && !Array.isArray(value)) {
        errors.push(`El campo '${field}' debe ser una lista.`);
      }
    }

    // 3. Longitud mínima y máxima para strings
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (rules.minLength && trimmed.length < rules.minLength) {
        errors.push(`El campo '${field}' debe tener al menos ${rules.minLength} caracteres.`);
      }
      if (rules.maxLength && trimmed.length > rules.maxLength) {
        errors.push(`El campo '${field}' no debe superar ${rules.maxLength} caracteres.`);
      }
    }

    // 4. Rango numérico
    if (rules.type === 'number' || rules.type === 'integer') {
      const num = Number(value);
      if (rules.min !== undefined && num < rules.min) {
        errors.push(`El campo '${field}' debe ser mayor o igual a ${rules.min}.`);
      }
      if (rules.max !== undefined && num > rules.max) {
        errors.push(`El campo '${field}' debe ser menor o igual a ${rules.max}.`);
      }
    }

    // 5. Valores permitidos (Enum)
    if (rules.enum && Array.isArray(rules.enum)) {
      if (!rules.enum.includes(value)) {
        errors.push(
          `El campo '${field}' tiene un valor inválido '${value}'. Valores permitidos: [${rules.enum.join(', ')}].`
        );
      }
    }

    // 6. Patrón Regex
    if (rules.pattern instanceof RegExp && !rules.pattern.test(value)) {
      errors.push(rules.patternMessage || `El campo '${field}' no cumple con el formato requerido.`);
    }
  }

  return errors;
}

/**
 * Middleware generador para validar req.body con un esquema dado.
 *
 * @param {object} schema
 * @returns {Function} Express middleware (req, res, next)
 */
function validateBody(schema) {
  return function (req, res, next) {
    const errors = validateObject(req.body, schema);
    if (errors.length > 0) {
      const err = new AppError('Error de validación de datos de entrada.', 400, errors);
      if (typeof next === 'function') {
        return next(err);
      }
      return res.status(400).json({
        success: false,
        error: err.message,
        code: 400,
        details: errors,
      });
    }
    if (typeof next === 'function') next();
  };
}

// ─── Esquemas predefinidos del dominio ITIL ElectroDesk ──────────────────────

const Schemas = Object.freeze({
  login: {
    username: { required: true, type: 'string', minLength: 3, maxLength: 50 },
    password: { required: true, type: 'string', minLength: 4 },
  },

  createTicket: {
    titulo: { required: true, type: 'string', minLength: 5, maxLength: 200 },
    descripcion: { required: true, type: 'string', minLength: 10 },
    categoria_id: { required: true, type: 'integer', min: 1 },
    impacto: { required: true, type: 'string', enum: ['Alto', 'Medio', 'Bajo'] },
    urgencia: { required: true, type: 'string', enum: ['Alta', 'Media', 'Baja'] },
    sede_incidente: { required: true, type: 'string', minLength: 3 },
    afecta_suministro: { required: false, type: 'integer', enum: [0, 1] },
    cliente_critico: { required: false, type: 'integer', enum: [0, 1] },
  },

  updateTicketStatus: {
    estado: {
      required: true,
      type: 'string',
      enum: [
        'Nuevo',
        'Asignado',
        'En Proceso',
        'En Espera de Materiales',
        'En Espera de Usuario',
        'Resuelto',
        'Cerrado',
        'Cancelado',
      ],
    },
    motivo: { required: false, type: 'string' },
    comentario: { required: false, type: 'string' },
  },

  escalateTicket: {
    nuevo_nivel: {
      required: true,
      type: 'string',
      enum: ['Nivel 2 - Especialista', 'Nivel 3 - Proveedor Externo'],
    },
    motivo: { required: true, type: 'string', minLength: 5 },
    especialista_id: { required: false, type: 'integer' },
  },

  resolveTicket: {
    solucion: { required: true, type: 'string', minLength: 10 },
    articulo_kb_id: { required: false, type: 'integer' },
  },

  closeTicket: {
    csat_puntuacion: { required: false, type: 'integer', min: 1, max: 5 },
    csat_comentario: { required: false, type: 'string' },
  },

  createRfc: {
    titulo: { required: true, type: 'string', minLength: 5, maxLength: 200 },
    descripcion: { required: true, type: 'string', minLength: 10 },
    tipo_cambio: { required: true, type: 'string', enum: ['Estándar', 'Normal', 'Emergencia'] },
    impacto_esperado: { required: true, type: 'string', minLength: 5 },
    plan_retorno: { required: true, type: 'string', minLength: 5 },
  },

  createArticleKb: {
    titulo: { required: true, type: 'string', minLength: 5, maxLength: 200 },
    categoria_id: { required: true, type: 'integer', min: 1 },
    contenido: { required: true, type: 'string', minLength: 20 },
    sintoma: { required: false, type: 'string' },
    causa_raiz: { required: false, type: 'string' },
    solucion: { required: false, type: 'string' },
    checklist_materiales: { required: false, type: 'string' },
  },
});

module.exports = {
  validateObject,
  validateBody,
  Schemas,
};
