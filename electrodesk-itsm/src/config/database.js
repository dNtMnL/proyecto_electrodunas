/**
 * @file database.js
 * @description Singleton de conexión SQLite con soporte para foreign keys,
 *              transacciones y helpers de consulta tipados.
 *              Usa el módulo nativo node:sqlite (Node.js ≥ 22.5).
 * @module config/database
 */

'use strict';

const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

// ─── Ruta absoluta a la base de datos ────────────────────────────────────────
const DB_PATH = path.resolve(
  __dirname,
  '../../database/electrodesk.db'
);

// ─── Singleton ────────────────────────────────────────────────────────────────
let _instance = null;

/**
 * Devuelve la instancia única de DatabaseSync.
 * La primera llamada abre la conexión y configura pragmas esenciales.
 * @returns {DatabaseSync}
 */
function getDatabase() {
  if (_instance) return _instance;

  _instance = new DatabaseSync(DB_PATH);

  // Integridad referencial obligatoria
  _instance.exec('PRAGMA foreign_keys = ON;');
  // WAL mejora concurrencia lecturas/escrituras simultáneas
  _instance.exec('PRAGMA journal_mode = WAL;');
  // Protección ante corrupción por corte de energía
  _instance.exec('PRAGMA synchronous = NORMAL;');

  return _instance;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Ejecuta una consulta SELECT y devuelve todas las filas.
 * @param {string} sql  - Sentencia SQL con parámetros posicionales (?)
 * @param {any[]}  [params=[]] - Valores para los parámetros
 * @returns {object[]}
 */
function queryAll(sql, params = []) {
  const db = getDatabase();
  const stmt = db.prepare(sql);
  return stmt.all(...params);
}

/**
 * Ejecuta una consulta SELECT y devuelve la primera fila o undefined.
 * @param {string} sql
 * @param {any[]}  [params=[]]
 * @returns {object|undefined}
 */
function queryOne(sql, params = []) {
  const db = getDatabase();
  const stmt = db.prepare(sql);
  return stmt.get(...params);
}

/**
 * Ejecuta INSERT / UPDATE / DELETE.
 * Devuelve { changes, lastInsertRowid }.
 * @param {string} sql
 * @param {any[]}  [params=[]]
 * @returns {{ changes: number, lastInsertRowid: number|bigint }}
 */
function run(sql, params = []) {
  const db = getDatabase();
  const stmt = db.prepare(sql);
  return stmt.run(...params);
}

/**
 * Envuelve múltiples operaciones en una transacción atómica.
 * Si el callback lanza, se hace ROLLBACK automáticamente.
 * @param {(helpers: { queryAll, queryOne, run }) => any} callback
 * @returns {any} - El valor retornado por el callback
 */
function transaction(callback) {
  const db = getDatabase();
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = callback({ queryAll, queryOne, run });
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch {}
    throw err;
  }
}

/**
 * Cierra la conexión (útil para tests y graceful shutdown).
 */
function closeDatabase() {
  if (_instance) {
    _instance.close();
    _instance = null;
  }
}

module.exports = {
  getDatabase,
  queryAll,
  queryOne,
  run,
  transaction,
  closeDatabase,
};
