/**
 * @file dashboard.view.js
 * @description Vista y controlador reactivo del Tablero Ejecutivo ITIL 4 (KPIs + Semáforo SLA + Chart.js).
 * @module client/views/dashboard.view
 */

(function (window) {
  'use strict';

  let chartEstados = null;
  let chartPrioridad = null;
  let chartCategoria = null;
  let chartSedes = null;

  async function loadDashboard() {
    try {
      const stats = await window.api.get('/api/dashboard/stats');
      renderKpiCards(stats);
      renderCharts(stats);
    } catch (err) {
      console.error('Error cargando métricas del Dashboard:', err);
      if (typeof window.showToast === 'function') {
        window.showToast('No se pudieron actualizar los indicadores del tablero.', 'error');
      }
    }
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.innerText = value;
  }

  function renderKpiCards(s) {
    setText('kpi-sla', `${s.slaCumplimiento ?? 0}%`);
    setText('kpi-fcr', `${s.fcrRate ?? 0}%`);
    setText('kpi-csat', `${s.csatScore ?? 5.0} / 5`);
    setText('kpi-abiertos', s.abiertos ?? 0);
    setText('kpi-pausados-sub', `${s.pausados ?? 0} pausados`);
    setText('kpi-total-sub', s.total ?? 0);
    setText('kpi-mttr', `${s.mttrHours ?? 0} h`);
    setText('kpi-mtta', `${s.mttaMinutes ?? 0} min`);
    setText('kpi-cmdb', `${s.cmdbCoverageRate ?? 0}%`);
    setText('kpi-checklists', s.checklistsVerificados ?? 0);
    setText('kpi-problems', s.problemasActivos ?? 0);

    const a = s.alertasSla || {};
    setText('sem-en-plazo', a.ticketsEnPlazo ?? 0);
    setText('sem-en-riesgo', a.ticketsEnRiesgo ?? 0);
    setText('sem-vencidos', a.ticketsVencidos ?? 0);
    setText('sem-pausados', a.ticketsPausados ?? 0);
  }

  function renderCharts(s) {
    if (typeof window.Chart === 'undefined') return;

    // 1. Estados (Doughnut)
    const ctxEstados = document.getElementById('chart-estados');
    if (ctxEstados) {
      const labels = (s.porEstado || []).map((e) => e.estado);
      const data = (s.porEstado || []).map((e) => e.count);
      if (chartEstados) {
        chartEstados.data.labels = labels;
        chartEstados.data.datasets[0].data = data;
        chartEstados.update();
      } else {
        chartEstados = new Chart(ctxEstados, {
          type: 'doughnut',
          data: {
            labels,
            datasets: [{
              data,
              backgroundColor: ['#0369a1', '#6d28d9', '#1d4ed8', '#eab308', '#10b981', '#64748b', '#ef4444'],
              borderWidth: 2,
              borderColor: '#ffffff',
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } },
          },
        });
      }
    }

    // 2. Prioridad (Bar)
    const ctxPrio = document.getElementById('chart-prioridad');
    if (ctxPrio) {
      const labels = (s.porPrioridad || []).map((p) => p.prioridad);
      const data = (s.porPrioridad || []).map((p) => p.count);
      if (chartPrioridad) {
        chartPrioridad.data.labels = labels;
        chartPrioridad.data.datasets[0].data = data;
        chartPrioridad.update();
      } else {
        chartPrioridad = new Chart(ctxPrio, {
          type: 'bar',
          data: {
            labels,
            datasets: [{
              label: 'Tickets',
              data,
              backgroundColor: ['#dc2626', '#ea580c', '#d97706', '#059669'],
              borderRadius: 6,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
          },
        });
      }
    }

    // 3. Categorías (Horizontal Bar)
    const ctxCat = document.getElementById('chart-categoria');
    if (ctxCat) {
      const labels = (s.porCategoria || []).map((c) => c.categoria || 'General');
      const data = (s.porCategoria || []).map((c) => c.count);
      if (chartCategoria) {
        chartCategoria.data.labels = labels;
        chartCategoria.data.datasets[0].data = data;
        chartCategoria.update();
      } else {
        chartCategoria = new Chart(ctxCat, {
          type: 'bar',
          data: {
            labels,
            datasets: [{
              label: 'Tickets',
              data,
              backgroundColor: '#0a3b74',
              borderRadius: 6,
            }],
          },
          options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { x: { beginAtZero: true, ticks: { precision: 0 } } },
          },
        });
      }
    }

    // 4. Sedes (Bar)
    const ctxSedes = document.getElementById('chart-sedes');
    if (ctxSedes) {
      const labels = (s.porSede || []).map((sd) => sd.sede || 'Ica');
      const data = (s.porSede || []).map((sd) => sd.count);
      if (chartSedes) {
        chartSedes.data.labels = labels;
        chartSedes.data.datasets[0].data = data;
        chartSedes.update();
      } else {
        chartSedes = new Chart(ctxSedes, {
          type: 'bar',
          data: {
            labels,
            datasets: [{
              label: 'Tickets',
              data,
              backgroundColor: '#e05a1f',
              borderRadius: 6,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
          },
        });
      }
    }
  }

  window.DashboardView = { load: loadDashboard };
})(window);
