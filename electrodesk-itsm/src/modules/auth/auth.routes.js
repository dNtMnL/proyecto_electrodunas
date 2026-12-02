/**
 * @file auth.routes.js
 * @description Rutas de autenticación para ElectroDesk ITSM.
 * @module modules/auth/auth.routes
 */

'use strict';

const AuthController = require('./auth.controller');
const { requireAuth } = require('../../middlewares/auth.middleware');
const { validateBody, Schemas } = require('../../middlewares/validator.middleware');

function registerAuthRoutes(app) {
  app.post('/api/auth/login', validateBody(Schemas.login), AuthController.login);
  app.post('/api/auth/demo-switch', AuthController.demoSwitch);
  app.get('/api/auth/me', requireAuth, AuthController.getProfile);
}

module.exports = registerAuthRoutes;
