/**
 * @file dashboard.controller.js
 * @description Controlador de analítica y métricas para el Dashboard gerencial ITIL 4.
 * @module modules/dashboard/dashboard.controller
 */

'use strict';

const MetricsService = require('../../services/MetricsService');
const db = require('../../config/database');

class DashboardController {
  static async getStats(req, res) {
    const summary = MetricsService.getDashboardSummary();

    const porEstadoArr = Object.entries(summary.distribuciones.porEstado)
      .filter(([, count]) => count > 0)
      .map(([estado, count]) => ({ estado, count }));

    const porPrioridadArr = Object.entries(summary.distribuciones.porPrioridad).map(([prioridad, count]) => ({
      prioridad,
      count,
    }));

    const porSedeArr = Object.entries(summary.distribuciones.porSede).map(([sede, count]) => ({
      sede,
      count,
    }));

    const porCategoriaArr = db.queryAll(`
      SELECT c.nombre AS categoria, count(t.id) AS count
      FROM tickets t
      LEFT JOIN categorias c ON t.categoria_id = c.id
      GROUP BY c.nombre
      ORDER BY count DESC;
    `);

    const abiertos = summary.backlogActivo;
    const enProgreso = summary.distribuciones.porEstado['En Proceso'] || 0;
    const pausados = (summary.distribuciones.porEstado['En Espera de Materiales'] || 0) +
                     (summary.distribuciones.porEstado['En Espera de Usuario'] || 0);
    const resueltos = (summary.distribuciones.porEstado['Resuelto'] || 0) +
                      (summary.distribuciones.porEstado['Cerrado'] || 0);

    return res.status(200).json({
      success: true,
      total: summary.totalTickets,
      abiertos,
      enProgreso,
      pausados,
      resueltos,
      slaCumplimiento: summary.kpis.slaComplianceRate,
      fcrRate: summary.kpis.fcrRate,
      csatScore: summary.kpis.csatAverage,
      mttrHours: summary.kpis.mttrHours,
      mttaMinutes: summary.kpis.mttaMinutes,
      recurrentRate: summary.kpis.recurrentRate,
      materialShortageRate: summary.kpis.materialShortageRate,
      cmdbCoverageRate: summary.kpis.cmdbCoverageRate,
      requestSlaRate: summary.kpis.requestSlaRate,
      checklistsVerificados: summary.kpis.checklistsVerificados,
      problemasActivos: summary.kpis.problemasActivos,
      porPrioridad: porPrioridadArr,
      porEstado: porEstadoArr,
      porCategoria: porCategoriaArr,
      porSede: porSedeArr,
      alertasSla: summary.alertasSla,
      topKnowledgeArticles: summary.topKnowledgeArticles,
      rfcStats: summary.rfcStats,
    });
  }
}

module.exports = DashboardController;
