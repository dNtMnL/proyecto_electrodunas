/**
 * @file kb.routes.js
 * @description Rutas de la Base de Conocimiento (KEDB) y Asistente Virtual N0.
 * @module modules/kb/kb.routes
 */

'use strict';

const KbController = require('./kb.controller');
const { optionalAuth } = require('../../middlewares/auth.middleware');

function registerKbRoutes(app) {
  app.get('/api/kb/assistant', optionalAuth, KbController.assistantQuery);
  app.get('/api/kb', optionalAuth, KbController.list);
  app.get('/api/kb/:id', optionalAuth, KbController.getById);
  app.post('/api/kb', optionalAuth, KbController.create);
}

module.exports = registerKbRoutes;
