/**
 * @file dashboard.view.js
 * @description Vista y controlador reactivo del Tablero Ejecutivo ITIL 4 (KPIs + Barra SLA + Chart.js).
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
    const ok = a.ticketsEnPlazo ?? 0;
    const risk = a.ticketsEnRiesgo ?? 0;
    const breach = a.ticketsVencidos ?? 0;
    const paused = a.ticketsPausados ?? 0;

    setText('sem-en-plazo', ok);
    setText('sem-en-riesgo', risk);
    setText('sem-vencidos', breach);
    setText('sem-pausados', paused);

    // Barra segmentada proporcional del Semáforo SLA
    const totalSem = ok + risk + breach + paused;
    setText('sla-bar-total-caption', `${totalSem} ${totalSem === 1 ? 'caso monitoreado' : 'casos monitoreados'}`);

    const setWidth = (id, count) => {
      const el = document.getElementById(id);
      if (!el) return;
      const pct = totalSem > 0 ? (count / totalSem) * 100 : 0;
      el.style.width = `${pct}%`;
      el.style.display = count > 0 ? 'block' : 'none';
    };
    setWidth('seg-en-plazo', ok);
    setWidth('seg-en-riesgo', risk);
    setWidth('seg-vencidos', breach);
    setWidth('seg-pausados', paused);
  }

  function renderCharts(s) {
    if (typeof window.Chart === 'undefined') return;

    const fontFamily = "'IBM Plex Sans', 'Segoe UI', Arial, sans-serif";
    const gridColor = '#ECEFF4';
    const tickColor = '#596372';

    const commonFont = { family: fontFamily, size: 11 };

    // 1. Estados (Doughnut sobrio)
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
              backgroundColor: ['#1E3A5F', '#3B6EA5', '#D97706', '#16A34A', '#94A3B8', '#64748B', '#DC2626'],
              borderWidth: 2,
              borderColor: '#FFFFFF',
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '64%',
            plugins: {
              legend: {
                position: 'bottom',
                labels: {
                  boxWidth: 10,
                  boxHeight: 10,
                  padding: 12,
                  color: tickColor,
                  font: commonFont,
                },
              },
            },
          },
        });
      }
    }

    // 2. Prioridad (Bar con semántica reservada P1–P4)
    const ctxPrio = document.getElementById('chart-prioridad');
    if (ctxPrio) {
      const labels = (s.porPrioridad || []).map((p) => p.prioridad);
      const data = (s.porPrioridad || []).map((p) => p.count);
      const prioColors = labels.map((l) => {
        if (l === 'P1') return '#DC2626';
        if (l === 'P2') return '#D97706';
        if (l === 'P3') return '#CA8A04';
        return '#16A34A';
      });
      if (chartPrioridad) {
        chartPrioridad.data.labels = labels;
        chartPrioridad.data.datasets[0].data = data;
        chartPrioridad.data.datasets[0].backgroundColor = prioColors;
        chartPrioridad.update();
      } else {
        chartPrioridad = new Chart(ctxPrio, {
          type: 'bar',
          data: {
            labels,
            datasets: [{
              label: 'Tickets',
              data,
              backgroundColor: prioColors,
              borderRadius: 4,
              maxBarThickness: 44,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false }, ticks: { color: tickColor, font: commonFont } },
              y: { beginAtZero: true, grid: { color: gridColor }, ticks: { precision: 0, color: tickColor, font: commonFont } },
            },
          },
        });
      }
    }

    // 3. Categorías (Horizontal Bar pizarra institucional)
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
              backgroundColor: '#1E3A5F',
              borderRadius: 4,
              maxBarThickness: 22,
            }],
          },
          options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { beginAtZero: true, grid: { color: gridColor }, ticks: { precision: 0, color: tickColor, font: commonFont } },
              y: { grid: { display: false }, ticks: { color: tickColor, font: commonFont } },
            },
          },
        });
      }
    }

    // 4. Sedes (Bar pizarra secundaria sobria)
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
              backgroundColor: '#3B587A',
              borderRadius: 4,
              maxBarThickness: 40,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false }, ticks: { color: tickColor, font: commonFont } },
              y: { beginAtZero: true, grid: { color: gridColor }, ticks: { precision: 0, color: tickColor, font: commonFont } },
            },
          },
        });
      }
    }
  }

  window.DashboardView = { load: loadDashboard };
})(window);
