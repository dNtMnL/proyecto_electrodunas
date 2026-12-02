/**
 * @file tickets.routes.js
 * @description Enrutador para tickets de soporte y atención de fallas.
 * @module modules/tickets/tickets.routes
 */

'use strict';

const TicketsController = require('./tickets.controller');
const { optionalAuth, requireAuth } = require('../../middlewares/auth.middleware');
const { validateBody, Schemas } = require('../../middlewares/validator.middleware');

function registerTicketRoutes(app) {
  // Lecturas
  app.get('/api/tickets', optionalAuth, TicketsController.list);
  app.get('/api/tickets/:id', optionalAuth, TicketsController.getById);
  app.get('/api/tickets/:id/history', optionalAuth, TicketsController.getHistory);

  // Creación
  app.post('/api/tickets', optionalAuth, validateBody(Schemas.createTicket), TicketsController.create);

  // Transiciones de estado y ciclo de vida
  app.post('/api/tickets/:id/status', optionalAuth, TicketsController.updateStatus);
  app.patch('/api/tickets/:id/status', optionalAuth, TicketsController.updateStatus);

  // Operaciones especializadas
  app.post('/api/tickets/:id/assign', optionalAuth, TicketsController.assign);
  app.post('/api/tickets/:id/escalate', optionalAuth, TicketsController.escalate);
  app.post('/api/tickets/:id/resolve', optionalAuth, TicketsController.resolve);
  app.post('/api/tickets/:id/close', optionalAuth, TicketsController.close);
}

module.exports = registerTicketRoutes;
