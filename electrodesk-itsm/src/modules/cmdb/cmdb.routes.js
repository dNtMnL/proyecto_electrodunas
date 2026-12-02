/**
 * @file cmdb.routes.js
 * @description Rutas de la CMDB y Gestión de Activos TI con Código de Barras.
 * @module modules/cmdb/cmdb.routes
 */

'use strict';

const CmdbController = require('./cmdb.controller');
const { optionalAuth } = require('../../middlewares/auth.middleware');

function registerCmdbRoutes(app) {
  app.get('/api/cmdb', optionalAuth, CmdbController.list);
  app.get('/api/cmdb/:id', optionalAuth, CmdbController.getById);
  app.post('/api/cmdb', optionalAuth, CmdbController.create);
}

module.exports = registerCmdbRoutes;
