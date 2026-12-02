/**
 * @file dashboard.routes.js
 * @description Rutas de analítica y estadísticas gerenciales.
 * @module modules/dashboard/dashboard.routes
 */

'use strict';

const DashboardController = require('./dashboard.controller');
const { optionalAuth } = require('../../middlewares/auth.middleware');

function registerDashboardRoutes(app) {
  app.get('/api/dashboard/stats', optionalAuth, DashboardController.getStats);
  app.get('/api/dashboard/summary', optionalAuth, DashboardController.getStats);
}

module.exports = registerDashboardRoutes;
