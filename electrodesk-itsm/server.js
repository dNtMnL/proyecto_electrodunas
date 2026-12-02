/**
 * @file server.js
 * @description Punto de entrada principal para ElectroDesk ITSM (v2.0 Modular Clean Architecture).
 *              Inicia el servidor modular en el puerto configurado.
 */

'use strict';

const path = require('node:path');
const { createServer } = require('./src/server.js');

const PORT = process.env.PORT || 3000;
const app = createServer();

app.listen(PORT, () => {
  console.log('================================================================');
  console.log('⚡ ELECTRODESK ITSM v2.0 (Clean Architecture Modular)');
  console.log('🏢 Organización: Electro Dunas S.A.A.');
  console.log(`🚀 Servidor ejecutándose en: http://localhost:${PORT}`);
  console.log(`📁 Directorio público: ${path.resolve(__dirname, 'public')}`);
  console.log('================================================================');
});
