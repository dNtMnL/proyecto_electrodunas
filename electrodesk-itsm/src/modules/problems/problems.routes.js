/**
 * @file problems.routes.js
 * @description Rutas de Gestión de Problemas y Causa Raíz (RCA - 5 Porqués e Ishikawa).
 * @module modules/problems/problems.routes
 */

'use strict';

const ProblemsController = require('./problems.controller');
const { optionalAuth } = require('../../middlewares/auth.middleware');

function registerProblemRoutes(app) {
  app.get('/api/problems', optionalAuth, ProblemsController.list);
  app.post('/api/problems', optionalAuth, ProblemsController.create);
  app.patch('/api/problems/:id/status', optionalAuth, ProblemsController.updateStatus);
}

module.exports = registerProblemRoutes;
