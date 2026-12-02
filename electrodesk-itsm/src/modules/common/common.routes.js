/**
 * @file common.routes.js
 * @description Rutas de catálogos y Administración TI (Usuarios, Categorías y Políticas de SLA).
 * @module modules/common/common.routes
 */

'use strict';

const CommonController = require('./common.controller');
const { optionalAuth, requireAuth } = require('../../middlewares/auth.middleware');
const { requireRole } = require('../../middlewares/rbac.middleware');

function registerCommonRoutes(app) {
  app.get('/api/users', optionalAuth, CommonController.getUsers);
  app.post('/api/users', requireAuth, requireRole('admin'), CommonController.createUser);
  app.patch('/api/users/:id/toggle', requireAuth, requireRole('admin'), CommonController.toggleUserActive);

  app.get('/api/categories', optionalAuth, CommonController.getCategories);
  app.post('/api/categories', requireAuth, requireRole('admin'), CommonController.createCategory);

  app.get('/api/sla/rules', optionalAuth, CommonController.getSlaRules);
  app.patch('/api/sla/rules/:id', requireAuth, requireRole('admin'), CommonController.updateSlaRule);
}

module.exports = registerCommonRoutes;
