/**
 * @file seed.js
 * @description Inicializa y puebla la base de datos SQLite electrodesk.db
 *              a partir de database/schema.sql y database/seed.sql.
 *              Uso: npm run seed  (o node database/seed.js)
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DB_PATH = path.resolve(__dirname, 'electrodesk.db');
const SCHEMA_PATH = path.resolve(__dirname, 'schema.sql');
const SEED_PATH = path.resolve(__dirname, 'seed.sql');

function resetAndSeed() {
  for (const suffix of ['', '-wal', '-shm']) {
    const file = DB_PATH + suffix;
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
    }
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  db.exec(fs.readFileSync(SEED_PATH, 'utf8'));

  const tables = [
    'roles', 'usuarios', 'categorias', 'elementos_configuracion',
    'configuracion_sla', 'articulos_conocimiento', 'tickets',
    'checklist_materiales', 'problemas_rca', 'historial_ticket',
    'solicitudes_cambio_rfc',
  ];

  console.log('==============================================================');
  console.log(' ElectroDesk ITSM v2.0 - Base de Datos Inicializada');
  console.log('==============================================================');
  for (const t of tables) {
    const row = db.prepare(`SELECT COUNT(*) AS c FROM ${t};`).get();
    console.log(`  [OK] ${t.padEnd(26)} -> ${row.c} registros`);
  }

  db.close();
  console.log('==============================================================');
}

if (require.main === module) {
  resetAndSeed();
}

module.exports = { resetAndSeed };
