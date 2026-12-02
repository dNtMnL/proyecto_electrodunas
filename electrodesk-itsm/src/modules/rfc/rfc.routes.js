/**
 * @file rfc.routes.js
 * @description Rutas de Solicitudes de Cambio (RFC) y Comité de Cambios Ligero (CAB).
 * @module modules/rfc/rfc.routes
 */

'use strict';

const RfcController = require('./rfc.controller');
const { optionalAuth } = require('../../middlewares/auth.middleware');

function registerRfcRoutes(app) {
  app.get('/api/rfc', optionalAuth, RfcController.list);
  app.post('/api/rfc', optionalAuth, RfcController.create);
  app.patch('/api/rfc/:id/status', optionalAuth, RfcController.updateStatus);
}

module.exports = registerRfcRoutes;
