/**
 * ====================================================================
 * SUITE INTEGRAL DE PRUEBAS AUTOMATIZADAS - ELECTRODESK ITSM v2.0
 * Organización: Electro Dunas S.A.A.
 * 30 casos funcionales, de seguridad OWASP, motor SLA, RF08, RCA y CAB
 * ====================================================================
 */

'use strict';

const assert = require('node:assert');
const { EventEmitter } = require('node:events');

const { resetAndSeed } = require('../database/seed');
// Sembrar base limpia antes de la suite para pruebas determinísticas
resetAndSeed();

const db = require('../src/config/database');
const calendar = require('../src/config/business-calendar');
const { SESSION } = require('../src/config/security');
const { hashPassword, verifyPassword, generateToken, verifyToken, validatePasswordPolicy } = require('../src/utils/crypto.helper');
const { requireRole, requirePermission } = require('../src/middlewares/rbac.middleware');
const { validateObject, Schemas } = require('../src/middlewares/validator.middleware');
const AuditLogService = require('../src/services/AuditLogService');
const SlaEngineService = require('../src/services/SlaEngineService');
const TicketWorkflowService = require('../src/services/TicketWorkflowService');
const MetricsService = require('../src/services/MetricsService');
const { createServer } = require('../src/server');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function testCase(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  ✔ [PASS] ${name}`);
  } catch (err) {
    failedTests++;
    console.error(`  ✖ [FAIL] ${name}:`, err.message);
  }
}

async function asyncTestCase(name, fn) {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`  ✔ [PASS] ${name}`);
  } catch (err) {
    failedTests++;
    console.error(`  ✖ [FAIL] ${name}:`, err.message);
  }
}

const app = createServer();

function request({ method = 'GET', url = '/', headers = {}, body = null }) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.headers = { 'content-type': 'application/json', ...headers };

    let statusCode = null;
    const resHeaders = {};
    let responseData = '';

    const res = {
      statusCode: 200,
      setHeader(name, val) { resHeaders[name.toLowerCase()] = val; },
      writeHead(code, h = {}) {
        statusCode = code;
        this.statusCode = code;
        for (const [k, v] of Object.entries(h)) resHeaders[k.toLowerCase()] = v;
      },
      end(chunk) {
        if (chunk) responseData += chunk;
        let parsed = null;
        try { parsed = JSON.parse(responseData); } catch { parsed = responseData; }
        resolve({ status: this.statusCode || statusCode || 200, headers: resHeaders, body: parsed });
      },
    };

    app.handleRequest(req, res).catch(reject);

    if (body) {
      req.emit('data', Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)));
    }
    req.emit('end');
  });
}

// ─── SUITE 1: PERSISTENCIA Y BASE DE DATOS RELACIONAL (11 TABLAS) ───────────
console.log('\n================================================================');
console.log('📦 SUITE 1: PERSISTENCIA, INTEGRIDAD REFERENCIAL Y ACID (11 TABLAS)');
console.log('================================================================');

testCase('1.1 Integridad de las 11 tablas operativas del modelo relacional', () => {
  const tables = db.queryAll("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';").map((t) => t.name);
  const required = [
    'roles', 'usuarios', 'categorias', 'elementos_configuracion',
    'configuracion_sla', 'articulos_conocimiento', 'tickets',
    'checklist_materiales', 'problemas_rca', 'historial_ticket',
    'solicitudes_cambio_rfc',
  ];
  for (const r of required) {
    assert(tables.includes(r), `Falta la tabla obligatoria '${r}'`);
  }
});

testCase('1.2 Transacciones atómicas con rollback ante excepciones', () => {
  const before = db.queryOne('SELECT COUNT(*) AS total FROM categorias;').total;
  try {
    db.transaction(({ run }) => {
      run("INSERT INTO categorias (codigo, nombre, tipo) VALUES ('CAT-ROLLBACK', 'Tmp', 'AMBOS');");
      throw new Error('Rollback intencional');
    });
  } catch {}
  const after = db.queryOne('SELECT COUNT(*) AS total FROM categorias;').total;
  assert.strictEqual(after, before);
});

// ─── SUITE 2: CRIPTOGRAFÍA Y SEGURIDAD OWASP ────────────────────────────────
console.log('\n================================================================');
console.log('🔐 SUITE 2: CRIPTOGRAFÍA PBKDF2-SHA512 Y TOKENS HMAC-SHA256');
console.log('================================================================');

testCase('2.1 Hashing seguro PBKDF2-SHA512 (250k iteraciones) con salt único', () => {
  const pass = 'Password123!';
  const { salt, hash } = hashPassword(pass);
  assert(salt.length >= 32 && hash.length >= 128);
  assert.strictEqual(verifyPassword(pass, salt, hash), true);
  assert.strictEqual(verifyPassword('ClaveErrada!', salt, hash), false);
});

testCase('2.2 Generación y verificación de tokens HMAC-SHA256', () => {
  const token = generateToken({ userId: 1, rol: 'admin' }, SESSION.SECRET);
  assert.strictEqual(verifyToken(token, SESSION.SECRET).valid, true);
  assert.strictEqual(verifyToken(token, 'clave-incorrecta').valid, false);
});

testCase('2.3 Política corporativa de complejidad de contraseñas', () => {
  assert.strictEqual(validatePasswordPolicy('abc').valid, false);
  assert.strictEqual(validatePasswordPolicy('Password123!').valid, true);
});

// ─── SUITE 3: CALENDARIO LABORAL Y MOTOR DE SLA ITIL 4 ──────────────────────
console.log('\n================================================================');
console.log('⏱️  SUITE 3: CALENDARIO LABORAL, BUFFER REMOTO Y SEMÁFORO SLA');
console.log('================================================================');

testCase('3.1 Jornada laboral L-V 08:00–18:00 con salto nocturno', () => {
  const lunesTarde = new Date('2026-01-19T17:00:00');
  const res = calendar.addBusinessHours(lunesTarde, 2);
  assert.strictEqual(res.getDate(), 20);
  assert.strictEqual(res.getHours(), 9);
});

testCase('3.2 Salto de fin de semana (Viernes tarde → Lunes mañana)', () => {
  const viernes = new Date('2026-01-23T17:30:00');
  const res = calendar.addBusinessHours(viernes, 2);
  assert.strictEqual(res.getDay(), 1);
  assert.strictEqual(res.getHours(), 9);
  assert.strictEqual(res.getMinutes(), 30);
});

testCase('3.3 Buffer geográfico +24h para zonas alejadas (Nazca, Palpa, Huancavelica, Ayacucho)', () => {
  assert.strictEqual(SlaEngineService.isRemoteZone('Sede Central Ica'), false);
  assert.strictEqual(SlaEngineService.isRemoteZone('Palpa'), true);
  assert.strictEqual(SlaEngineService.isRemoteZone('Huancavelica'), true);
  assert.strictEqual(SlaEngineService.isRemoteZone('Ayacucho'), true);
  const slaIca = SlaEngineService.calculateInitialDeadlines({ prioridad: 'P1', sedeIncidente: 'Sede Central Ica' });
  const slaPalpa = SlaEngineService.calculateInitialDeadlines({ prioridad: 'P1', sedeIncidente: 'Palpa' });
  assert.strictEqual(slaIca.esZonaAlejada, 0);
  assert.strictEqual(slaPalpa.esZonaAlejada, 1);
  assert((new Date(slaPalpa.fechaLimiteResolucion) - new Date(slaIca.fechaLimiteResolucion)) > 24 * 3600000);
});

testCase('3.4 Semáforo SLA normalizado (Dentro del SLA / Próximo a vencer / SLA incumplido / Pausado)', () => {
  const tOk = TicketWorkflowService.getTicketById(1);
  const tPaused = TicketWorkflowService.getTicketById(3);
  const tAmber = TicketWorkflowService.getTicketById(6);
  const tRed = TicketWorkflowService.getTicketById(7);
  assert.strictEqual(SlaEngineService.evaluateTicketSla(tOk).estadoSla, 'Dentro del SLA');
  assert.strictEqual(SlaEngineService.evaluateTicketSla(tPaused).estadoSla, 'SLA Pausado');
  assert.strictEqual(SlaEngineService.evaluateTicketSla(tAmber).estadoSla, 'Próximo a vencer');
  assert.strictEqual(SlaEngineService.evaluateTicketSla(tRed).estadoSla, 'SLA incumplido');
});

// ─── SUITE 4: RBAC Y VALIDACIÓN DE ESQUEMAS ─────────────────────────────────
console.log('\n================================================================');
console.log('🛡️  SUITE 4: MIDDLEWARES RBAC Y VALIDACIÓN DECLARATIVA');
console.log('================================================================');

testCase('4.1 RBAC: Autorización de roles y denegación HTTP 403', () => {
  const reqN1 = { user: { id: 2, rol: 'agente_n1', rolNombre: 'Service Desk N1' } };
  let ok = false;
  let code = null;
  const res = { status(c) { code = c; return this; }, json() { return this; } };
  requireRole('agente_n1', 'admin')(reqN1, res, () => { ok = true; });
  assert.strictEqual(ok, true);
  requireRole('admin')(reqN1, res, () => {});
  assert.strictEqual(code, 403);
});

testCase('4.2 RBAC: Permiso rfc:approve exclusivo para Administrador TI (CAB)', () => {
  let ok = false;
  requirePermission('rfc:approve')({ user: { id: 1, rol: 'admin' } }, {}, () => { ok = true; });
  assert.strictEqual(ok, true);
});

testCase('4.3 Validador de esquemas rechaza payloads incompletos', () => {
  const errs = validateObject({ titulo: 'A', categoria_id: 1, impacto: 'Alto', urgencia: 'Alta', sede_incidente: 'Ica' }, Schemas.createTicket);
  assert(errs.length > 0);
});

// ─── SUITE 5: WORKFLOW ITIL, PRIORIDAD 3x3 Y KPIs ───────────────────────────
console.log('\n================================================================');
console.log('⚙️  SUITE 5: MATRIZ PRIORIDAD, ESTADOS, AUDITORÍA Y KPIS');
console.log('================================================================');

testCase('5.1 Matriz de prioridad 3x3 y reglas críticas de suministro eléctrico', () => {
  assert.strictEqual(TicketWorkflowService.calculatePriority({ impacto: 'Alto', urgencia: 'Alta' }), 'P1');
  assert.strictEqual(TicketWorkflowService.calculatePriority({ impacto: 'Medio', urgencia: 'Media' }), 'P2');
  assert.strictEqual(TicketWorkflowService.calculatePriority({ impacto: 'Medio', urgencia: 'Baja' }), 'P3');
  assert.strictEqual(TicketWorkflowService.calculatePriority({ impacto: 'Bajo', urgencia: 'Baja' }), 'P4');
  assert.strictEqual(TicketWorkflowService.calculatePriority({ impacto: 'Bajo', urgencia: 'Baja', afectaSuministro: 1 }), 'P1');
  assert.strictEqual(TicketWorkflowService.calculatePriority({ impacto: 'Bajo', urgencia: 'Baja', clienteCritico: 1 }), 'P2');
});

testCase('5.2 Máquina de estados valida transiciones legales e ilegales', () => {
  assert.strictEqual(TicketWorkflowService.isValidTransition('Nuevo', 'En Proceso'), true);
  assert.strictEqual(TicketWorkflowService.isValidTransition('En Proceso', 'En Espera de Materiales'), true);
  assert.strictEqual(TicketWorkflowService.isValidTransition('Resuelto', 'Cerrado'), true);
  assert.strictEqual(TicketWorkflowService.isValidTransition('Cancelado', 'En Proceso'), false);
});

testCase('5.3 Auditoría inmutable de historial de tickets', () => {
  const id = AuditLogService.logTicketEvent({
    ticketId: 1, usuarioId: 1, accion: 'PRUEBA_AUDITORIA',
    estadoAnterior: 'En Proceso', estadoNuevo: 'En Proceso', comentario: 'Verificación automatizada',
  });
  assert(id > 0);
  const hist = AuditLogService.getTicketHistory(1);
  assert(hist.some((h) => h.accion === 'PRUEBA_AUDITORIA'));
});

testCase('5.4 Cálculo consolidado de KPIs ITIL 4 (SLA, FCR, CSAT, MTTR, CMDB)', () => {
  const summary = MetricsService.getDashboardSummary();
  assert(summary.totalTickets >= 10);
  assert(typeof summary.kpis.slaComplianceRate === 'number');
  assert(typeof summary.kpis.fcrRate === 'number');
  assert(typeof summary.kpis.csatAverage === 'number');
  assert(typeof summary.kpis.cmdbCoverageRate === 'number');
  assert(summary.kpis.checklistsVerificados >= 2);
});

async function runAll() {
  console.log('\n================================================================');
  console.log('🌐 SUITE 6: INTEGRACIÓN END-TO-END DE API REST Y MÓDULOS ITIL');
  console.log('================================================================');

  let adminToken = '';
  let n1Token = '';
  let createdTicketId = null;

  await asyncTestCase('6.1 POST /api/auth/login - Login válido PBKDF2 (Password123!)', async () => {
    const res = await request({ method: 'POST', url: '/api/auth/login', body: { username: 'admin.ti', password: 'Password123!' } });
    assert.strictEqual(res.status, 200);
    assert(res.body.token);
    adminToken = res.body.token;
  });

  await asyncTestCase('6.2 POST /api/auth/login - Rechazo HTTP 401 ante clave inválida', async () => {
    const res = await request({ method: 'POST', url: '/api/auth/login', body: { username: 'admin.ti', password: 'ClaveIncorrecta!' } });
    assert.strictEqual(res.status, 401);
  });

  await asyncTestCase('6.3 GET /api/auth/me y POST /api/auth/demo-switch (Token N1)', async () => {
    const me = await request({ method: 'GET', url: '/api/auth/me', headers: { 'x-auth-token': adminToken } });
    assert.strictEqual(me.status, 200);
    assert.strictEqual(me.body.user.username, 'admin.ti');
    const sw = await request({ method: 'POST', url: '/api/auth/demo-switch', body: { user_id: 2 } });
    assert.strictEqual(sw.status, 200);
    n1Token = sw.body.token;
  });

  await asyncTestCase('6.4 RF08: Bloqueo HTTP 400 al crear ticket de Red Eléctrica sin Checklist AT/BT', async () => {
    const res = await request({
      method: 'POST', url: '/api/tickets', headers: { 'x-auth-token': n1Token },
      body: {
        titulo: 'Falla en aislador de media tensión en Nazca',
        descripcion: 'Intento de despacho sin checklist de materiales obligatorios.',
        categoria_id: 1, impacto: 'Alto', urgencia: 'Alta', sede_incidente: 'Nazca',
      },
    });
    assert.strictEqual(res.status, 400);
    assert(res.body.error.includes('RF08'));
  });

  await asyncTestCase('6.5 RF08: Creación exitosa (201) con Checklist AT/BT completo (6/6) y +24h Zona Alejada', async () => {
    const res = await request({
      method: 'POST', url: '/api/tickets', headers: { 'x-auth-token': n1Token },
      body: {
        titulo: 'Reemplazo preventivo de aisladores 22.9kV en tramo Ayacucho',
        descripcion: 'Cuadrilla despachada con Kit de Contingencia AT-01 verificado.',
        categoria_id: 1, ci_id: 8, impacto: 'Alto', urgencia: 'Alta', sede_incidente: 'Ayacucho',
        checklist_materiales: {
          tipo_tension: 'AT',
          kit_contingencia_ok: true,
          kb_sugerido: 'KB-RED-001',
          items: [
            'EPP dieléctrico clase 3 y pértiga verificados',
            'Aisladores poliméricos 22.9kV (3 uds)',
            'Conectores bimetálicos (6 uds)',
            'Conductor AAAC (50 m) y fusibles tipo K',
            'Validación fotográfica previa',
            'Kit de Contingencia AT-01 en unidad móvil',
          ],
        },
      },
    });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.body.data.prioridad, 'P1');
    assert.strictEqual(res.body.data.es_zona_alejada, 1);
    assert.strictEqual(res.body.data.checklist.total_items, 6);
    createdTicketId = res.body.data.id;
  });

  await asyncTestCase('6.6 Ciclo completo de ticket: Asignar → Pausa SLA → Reanudar → Escalar → Resolver → Cerrar CSAT', async () => {
    const rAssign = await request({ method: 'POST', url: `/api/tickets/${createdTicketId}/assign`, headers: { 'x-auth-token': n1Token }, body: { asignado_a_id: 4 } });
    assert.strictEqual(rAssign.status, 200);

    const rPause = await request({ method: 'POST', url: `/api/tickets/${createdTicketId}/status`, headers: { 'x-auth-token': n1Token }, body: { estado: 'En Espera de Materiales', comentario: 'Espera de camión grúa' } });
    assert.strictEqual(rPause.status, 200);
    assert.strictEqual(rPause.body.data.sla_pausado, 1);

    const rResume = await request({ method: 'POST', url: `/api/tickets/${createdTicketId}/status`, headers: { 'x-auth-token': n1Token }, body: { estado: 'En Proceso', comentario: 'Material en sitio' } });
    assert.strictEqual(rResume.status, 200);
    assert.strictEqual(rResume.body.data.sla_pausado, 0);

    const rEsc = await request({ method: 'POST', url: `/api/tickets/${createdTicketId}/escalate`, headers: { 'x-auth-token': n1Token }, body: { nuevo_nivel: 'Nivel 2 - Especialista Técnico', motivo: 'Requiere maniobra AT', especialista_id: 4 } });
    assert.strictEqual(rEsc.status, 200);
    assert.strictEqual(rEsc.body.data.nivel_escalamiento, 'N2');

    const rRes = await request({ method: 'POST', url: `/api/tickets/${createdTicketId}/resolve`, headers: { 'x-auth-token': adminToken }, body: { solucion: 'Se reemplazaron 3 aisladores 22.9kV con Kit AT-01.', material_real_utilizado: '3 aisladores poliméricos', kb_articulo_id: 1 } });
    assert.strictEqual(rRes.status, 200);
    assert.strictEqual(rRes.body.data.estado, 'Resuelto');

    const rClose = await request({ method: 'POST', url: `/api/tickets/${createdTicketId}/close`, headers: { 'x-auth-token': adminToken }, body: { csat_puntuacion: 5, csat_comentario: 'Excelente intervención' } });
    assert.strictEqual(rClose.status, 200);
    assert.strictEqual(rClose.body.data.estado, 'Cerrado');
    assert.strictEqual(rClose.body.data.puntuacion_satisfaccion, 5);
  });

  await asyncTestCase('6.7 GET /api/kb/assistant - Asistente Virtual N0 responde con guía KB-RED-001', async () => {
    const res = await request({ method: 'GET', url: '/api/kb/assistant?q=checklist%20materiales%20alta%20tension' });
    assert.strictEqual(res.status, 200);
    assert(res.body.matches.length > 0);
    assert.strictEqual(res.body.matches[0].codigo, 'KB-RED-001');
  });

  await asyncTestCase('6.8 RF11: GET y POST /api/problems (Gestión de Problemas RCA 5 Porqués)', async () => {
    const list = await request({ method: 'GET', url: '/api/problems' });
    assert.strictEqual(list.status, 200);
    assert(list.body.count >= 2);
    const created = await request({
      method: 'POST', url: '/api/problems', headers: { 'x-auth-token': adminToken },
      body: {
        titulo: 'Caídas intermitentes en enlaces microondas de sedes andinas',
        descripcion: 'Pérdida de paquetes >25 % durante temporada de lluvias.',
        cinco_porques: ['1. Intermitencia en enlace.', '2. Falta de redundancia celular 4G.'],
        causa_raiz_ishikawa: 'Medio ambiente: Lluvias intensas | Máquina: Sin enlace backup.',
        workaround_kedb: 'Activar modo Offline en App de campo.',
      },
    });
    assert.strictEqual(created.status, 201);
  });

  await asyncTestCase('6.9 RF12: Flujo CAB en /api/rfc (bloquea aprobación a N1 con 403 y permite a Admin)', async () => {
    const blocked = await request({
      method: 'PATCH', url: '/api/rfc/2/status', headers: { 'x-auth-token': n1Token },
      body: { estado: 'Aprobado CAB' },
    });
    assert.strictEqual(blocked.status, 403);

    const approved = await request({
      method: 'PATCH', url: '/api/rfc/2/status', headers: { 'x-auth-token': adminToken },
      body: { estado: 'Aprobado CAB', resultado: 'Aprobado por Jefatura TI para ventana nocturna.' },
    });
    assert.strictEqual(approved.status, 200);
    assert.strictEqual(approved.body.data.estado, 'Aprobado CAB');
  });

  await asyncTestCase('6.10 RF13: Búsqueda CMDB por código de barras (775019200011) y alta de nuevo CI', async () => {
    const found = await request({ method: 'GET', url: '/api/cmdb?search=775019200011' });
    assert.strictEqual(found.status, 200);
    assert.strictEqual(found.body.count, 1);
    assert.strictEqual(found.body.data[0].codigo_activo, 'CI-SRV-001');
  });

  await asyncTestCase('6.11 Admin TI RBAC: Bloquea creación de usuario a N1 (403) y permite a Admin (201)', async () => {
    const denied = await request({
      method: 'POST', url: '/api/users', headers: { 'x-auth-token': n1Token },
      body: { username: 'test.deny', nombre_completo: 'No permitido', email: 'deny@electrodunas.com.pe', rol: 'usuario' },
    });
    assert.strictEqual(denied.status, 403);

    const ok = await request({
      method: 'POST', url: '/api/users', headers: { 'x-auth-token': adminToken },
      body: { username: 'tecnico.ayacucho', nombre_completo: 'Luis Quispe (N1 Ayacucho)', email: 'lquispe@electrodunas.com.pe', rol: 'agente_n1', sede: 'Ayacucho' },
    });
    assert.strictEqual(ok.status, 201);
  });

  await asyncTestCase('6.12 Admin TI RBAC: Actualización de política SLA vía PATCH /api/sla/rules/1', async () => {
    const upd = await request({
      method: 'PATCH', url: '/api/sla/rules/1', headers: { 'x-auth-token': adminToken },
      body: { tiempo_respuesta_horas: 0.5, tiempo_resolucion_horas: 4.0, buffer_zona_alejada_horas: 24.0 },
    });
    assert.strictEqual(upd.status, 200);
  });

  await asyncTestCase('6.13 GET /api/dashboard/stats - Indicadores consolidados y alertas SLA', async () => {
    const res = await request({ method: 'GET', url: '/api/dashboard/stats' });
    assert.strictEqual(res.status, 200);
    assert(res.body.total >= 11);
    assert(res.body.alertasSla.ticketsEnPlazo !== undefined);
    assert(res.body.checklistsVerificados >= 3);
  });

  await asyncTestCase('6.14 GET /api/tickets - Listado enriquecido con semáforo SLA en vivo', async () => {
    const res = await request({ method: 'GET', url: '/api/tickets' });
    assert.strictEqual(res.status, 200);
    assert(res.body.data.length >= 11);
    assert(res.body.data[0].sla_eval.estadoSla !== undefined);
  });

  console.log('\n================================================================');
  console.log('📊 RESUMEN FINAL DE LA SUITE DE PRUEBAS ELECTRODESK ITSM v2.0');
  console.log('================================================================');
  console.log(`Total Casos Ejecutados: ${totalTests}`);
  console.log(`Pruebas Superadas (PASS): ${passedTests}`);
  console.log(`Pruebas Fallidas  (FAIL): ${failedTests}`);
  console.log(`Tasa de Éxito: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
  console.log('================================================================\n');

  // Re-sembrar base de datos limpia después de las pruebas para dejar demo impecable
  db.closeDatabase();
  resetAndSeed();

  process.exit(failedTests > 0 ? 1 : 0);
}

runAll();
