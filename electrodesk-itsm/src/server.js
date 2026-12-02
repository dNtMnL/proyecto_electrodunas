/**
 * @file server.js
 * @description Servidor modular central de ElectroDesk ITSM (Clean Architecture).
 *              Ensambla la configuración, middlewares, servicios de negocio,
 *              enrutadores de dominio y servicio de estáticos sin dependencias externas.
 * @module server
 */

'use strict';

const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const { createApp } = require('./utils/http.helper');
const { getDatabase } = require('./config/database');

// Enrutadores modulares por dominio
const registerAuthRoutes = require('./modules/auth/auth.routes');
const registerTicketRoutes = require('./modules/tickets/tickets.routes');
const registerDashboardRoutes = require('./modules/dashboard/dashboard.routes');
const registerKbRoutes = require('./modules/kb/kb.routes');
const registerCmdbRoutes = require('./modules/cmdb/cmdb.routes');
const registerRfcRoutes = require('./modules/rfc/rfc.routes');
const registerProblemRoutes = require('./modules/problems/problems.routes');
const registerCommonRoutes = require('./modules/common/common.routes');

const PORT = process.env.PORT || 3000;
const DB_PATH = path.resolve(__dirname, '../database/electrodesk.db');
const PUBLIC_DIR = path.resolve(__dirname, '../public');

/**
 * Inicializa la base de datos si el archivo no existe aún.
 */
function ensureDatabase() {
  if (!fs.existsSync(DB_PATH)) {
    console.log('[DB] Base de datos no encontrada. Inicializando desde schema.sql y seed.sql...');
    const dbDir = path.dirname(DB_PATH);
    if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

    const schemaPath = path.resolve(__dirname, '../database/schema.sql');
    const seedPath = path.resolve(__dirname, '../database/seed.sql');

    const tempDb = new DatabaseSync(DB_PATH);
    if (fs.existsSync(schemaPath)) {
      tempDb.exec(fs.readFileSync(schemaPath, 'utf8'));
    }
    if (fs.existsSync(seedPath)) {
      tempDb.exec(fs.readFileSync(seedPath, 'utf8'));
    }
    tempDb.close();
    console.log('[DB] Base de datos inicializada correctamente.');
  }

  // Despertar el singleton y aplicar pragmas
  getDatabase();
}

/**
 * Construye y configura la aplicación modular.
 * @returns {object} Aplicación lista para escuchar peticiones
 */
function createServer() {
  ensureDatabase();

  const app = createApp({ publicDir: PUBLIC_DIR });

  // Registro de todos los dominios
  registerAuthRoutes(app);
  registerTicketRoutes(app);
  registerDashboardRoutes(app);
  registerKbRoutes(app);
  registerCmdbRoutes(app);
  registerRfcRoutes(app);
  registerProblemRoutes(app);
  registerCommonRoutes(app);

  return app;
}

// Iniciar servidor si se ejecuta directamente
if (require.main === module) {
  const app = createServer();
  app.listen(PORT, () => {
    console.log('================================================================');
    console.log(`⚡ ELECTRODESK ITSM v2.0 (Clean Architecture Modular)`);
    console.log(`🏢 Organización: Electro Dunas S.A.A.`);
    console.log(`🚀 Servidor ejecutándose en: http://localhost:${PORT}`);
    console.log(`📁 Directorio público: ${PUBLIC_DIR}`);
    console.log('================================================================');
  });
}

module.exports = {
  createServer,
};
