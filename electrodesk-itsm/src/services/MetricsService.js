/**
 * @file MetricsService.js
 * @description Servicio de analítica, cómputo dinámico de KPIs ITIL 4 (Cap. IX)
 *              y semáforo operacional en vivo para ElectroDesk ITSM.
 * @module services/MetricsService
 */

'use strict';

const db = require('../config/database');
const SlaEngineService = require('./SlaEngineService');

class MetricsService {
  static getDashboardSummary() {
    const tickets = db.queryAll(`
      SELECT id, codigo, titulo, tipo, categoria_id, ci_id, prioridad, estado, sede_incidente,
             es_zona_alejada, created_at, fecha_primera_respuesta, fecha_resolucion, fecha_cierre,
             fecha_limite_resolucion, sla_pausado, fecha_inicio_pausa, segundos_pausados,
             resolucion_primer_contacto, es_recurrente, hubo_falta_material, puntuacion_satisfaccion
      FROM tickets;
    `);

    const totalTickets = tickets.length;

    const porEstado = {
      'Nuevo': 0,
      'Asignado': 0,
      'En Proceso': 0,
      'En Espera de Materiales': 0,
      'En Espera de Usuario': 0,
      'Resuelto': 0,
      'Cerrado': 0,
      'Cancelado': 0,
    };

    const porPrioridad = { P1: 0, P2: 0, P3: 0, P4: 0 };
    const porSede = {};

    let totalResueltosOCerrados = 0;
    let resueltosEnSla = 0;
    let sumaHorasResolucion = 0;
    let totalConTiempoResolucion = 0;
    let sumaMinutosRespuesta = 0;
    let totalConTiempoRespuesta = 0;

    let totalFcr = 0;
    let totalRecurrentes = 0;
    let totalRedElectrica = 0;
    let totalFaltaMaterial = 0;
    let totalConCi = 0;
    let totalSolicitudesCerradas = 0;
    let solicitudesEnSla = 0;

    let sumaCsat = 0;
    let encuestasCsatCount = 0;

    let ticketsEnPlazoCount = 0;
    let ticketsEnRiesgoCount = 0;
    let ticketsVencidosCount = 0;
    let ticketsPausadosCount = 0;

    for (const t of tickets) {
      const estadoNorm = t.estado === 'En Progreso' ? 'En Proceso' : t.estado;
      if (porEstado[estadoNorm] !== undefined) porEstado[estadoNorm]++;
      if (porPrioridad[t.prioridad] !== undefined) porPrioridad[t.prioridad]++;

      const sede = t.sede_incidente || 'Sede Central Ica';
      porSede[sede] = (porSede[sede] || 0) + 1;

      if (t.es_recurrente === 1) totalRecurrentes++;
      if (t.categoria_id === 1) {
        totalRedElectrica++;
        if (t.hubo_falta_material === 1) totalFaltaMaterial++;
      }
      if (t.ci_id) totalConCi++;

      const slaEval = SlaEngineService.evaluateTicketSla(t);

      if (slaEval.isFinal && estadoNorm !== 'Cancelado') {
        totalResueltosOCerrados++;
        if (slaEval.cumplido) resueltosEnSla++;
        if (t.tipo === 'SOLICITUD') {
          totalSolicitudesCerradas++;
          if (slaEval.cumplido) solicitudesEnSla++;
        }
      } else if (estadoNorm !== 'Cancelado') {
        if (slaEval.pausado) ticketsPausadosCount++;
        else if (slaEval.vencido) ticketsVencidosCount++;
        else if (slaEval.semaforo === 'orange') ticketsEnRiesgoCount++;
        else ticketsEnPlazoCount++;
      }

      if (t.created_at && t.fecha_primera_respuesta) {
        const cDate = new Date(t.created_at);
        const rDate = new Date(t.fecha_primera_respuesta);
        if (!isNaN(cDate) && !isNaN(rDate) && rDate >= cDate) {
          sumaMinutosRespuesta += (rDate - cDate) / 60000;
          totalConTiempoRespuesta++;
        }
      }

      if (t.created_at && (t.fecha_resolucion || t.fecha_cierre)) {
        const cDate = new Date(t.created_at);
        const rDate = new Date(t.fecha_resolucion || t.fecha_cierre);
        if (!isNaN(cDate) && !isNaN(rDate) && rDate >= cDate) {
          const grossHours = (rDate - cDate) / 3600000;
          const pausedHours = (t.segundos_pausados || 0) / 3600;
          sumaHorasResolucion += Math.max(0.1, grossHours - pausedHours);
          totalConTiempoResolucion++;
        }
      }

      if (t.resolucion_primer_contacto === 1) totalFcr++;

      if (t.puntuacion_satisfaccion && t.puntuacion_satisfaccion > 0) {
        sumaCsat += t.puntuacion_satisfaccion;
        encuestasCsatCount++;
      }
    }

    const mttrHours = totalConTiempoResolucion > 0
      ? Number((sumaHorasResolucion / totalConTiempoResolucion).toFixed(1))
      : 0;
    const mttaMinutes = totalConTiempoRespuesta > 0
      ? Math.round(sumaMinutosRespuesta / totalConTiempoRespuesta)
      : 0;
    const fcrRate = totalResueltosOCerrados > 0
      ? Number(((totalFcr / totalResueltosOCerrados) * 100).toFixed(1))
      : 0;
    const slaComplianceRate = totalResueltosOCerrados > 0
      ? Number(((resueltosEnSla / totalResueltosOCerrados) * 100).toFixed(1))
      : 100.0;
    const csatAverage = encuestasCsatCount > 0
      ? Number((sumaCsat / encuestasCsatCount).toFixed(2))
      : 5.0;
    const recurrentRate = totalTickets > 0
      ? Number(((totalRecurrentes / totalTickets) * 100).toFixed(1))
      : 0;
    const materialShortageRate = totalRedElectrica > 0
      ? Number(((totalFaltaMaterial / totalRedElectrica) * 100).toFixed(1))
      : 0;
    const cmdbCoverageRate = totalTickets > 0
      ? Number(((totalConCi / totalTickets) * 100).toFixed(1))
      : 0;
    const requestSlaRate = totalSolicitudesCerradas > 0
      ? Number(((solicitudesEnSla / totalSolicitudesCerradas) * 100).toFixed(1))
      : 100.0;

    const backlogActivo = porEstado['Nuevo'] +
      porEstado['Asignado'] +
      porEstado['En Proceso'] +
      porEstado['En Espera de Materiales'] +
      porEstado['En Espera de Usuario'];

    const checklistRow = db.queryOne('SELECT COUNT(*) AS c FROM checklist_materiales WHERE kit_contingencia_ok = 1;');
    const problemsRow = db.queryOne("SELECT COUNT(*) AS c FROM problemas_rca WHERE estado != 'Cerrado';");
    const topKb = db.queryAll(`
      SELECT id, codigo, titulo, veces_utilizado, visitas
      FROM articulos_conocimiento
      ORDER BY veces_utilizado DESC, visitas DESC
      LIMIT 5;
    `);
    const rfcStats = db.queryAll(`
      SELECT estado, COUNT(*) AS total
      FROM solicitudes_cambio_rfc
      GROUP BY estado;
    `);

    return {
      totalTickets,
      backlogActivo,
      kpis: {
        mttrHours,
        mttaMinutes,
        fcrRate,
        slaComplianceRate,
        csatAverage,
        encuestasCsatCount,
        recurrentRate,
        materialShortageRate,
        cmdbCoverageRate,
        requestSlaRate,
        checklistsVerificados: checklistRow ? checklistRow.c : 0,
        problemasActivos: problemsRow ? problemsRow.c : 0,
      },
      alertasSla: {
        ticketsEnPlazo: ticketsEnPlazoCount,
        ticketsEnRiesgo: ticketsEnRiesgoCount,
        ticketsVencidos: ticketsVencidosCount,
        ticketsPausados: ticketsPausadosCount,
      },
      distribuciones: {
        porEstado,
        porPrioridad,
        porSede,
      },
      topKnowledgeArticles: topKb,
      rfcStats,
    };
  }
}

module.exports = MetricsService;
