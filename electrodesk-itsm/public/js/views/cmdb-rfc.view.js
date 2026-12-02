/**
 * @file cmdb-rfc.view.js
 * @description Vista de CMDB (con Código de Barras y conteo de tickets) y RFC (flujo Comité CAB).
 * @module client/views/cmdb-rfc.view
 */

(function (window) {
  'use strict';

  function escapeHtml(text) {
    if (!text) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  async function loadCMDB() {
    const search = (document.getElementById('cmdb-search')?.value || '').trim();
    const tipo = document.getElementById('cmdb-filter-tipo')?.value || '';
    const params = {};
    if (search) params.search = search;
    if (tipo) params.tipo = tipo;

    try {
      const res = await window.api.get('/api/cmdb', params);
      const items = Array.isArray(res) ? res : (res.data || []);
      const tbody = document.getElementById('tbody-cmdb');
      if (!tbody) return;
      tbody.innerHTML = '';

      if (items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; padding:24px; color:var(--text-muted);">No se encontraron activos en la CMDB.</td></tr>';
        return;
      }

      items.forEach((ci) => {
        const tr = document.createElement('tr');
        const prioBadge = ci.criticidad === 'Alta' ? 'badge-p1' : ci.criticidad === 'Media' ? 'badge-p2' : 'badge-p4';

        tr.innerHTML = `
          <td><strong style="color:var(--color-brand-primary-700); font-family:var(--font-family-mono);">${escapeHtml(ci.codigo_activo)}</strong></td>
          <td><span class="barcode-pill">${escapeHtml(ci.codigo_barras || 'N/A')}</span></td>
          <td>
            <strong>${escapeHtml(ci.nombre)}</strong><br>
            <span style="font-size:11px; color:var(--text-muted);">${escapeHtml(ci.descripcion || '')}</span>
          </td>
          <td>${escapeHtml(ci.tipo)}</td>
          <td><span class="badge ${prioBadge}">${escapeHtml(ci.criticidad)}</span></td>
          <td>${escapeHtml(ci.ubicacion)}</td>
          <td>${escapeHtml(ci.responsable_nombre || 'Área TI')}</td>
          <td><strong style="color:var(--primary);">${ci.tickets_asociados || 0}</strong></td>
          <td><span class="status-pill status-resuelto">${escapeHtml(ci.estado || 'Operativo')}</span></td>
        `;
        tbody.appendChild(tr);
      });
    } catch (err) {
      console.error('Error cargando CMDB:', err);
      if (typeof window.showToast === 'function') {
        window.showToast('Error al cargar el inventario CMDB.', 'error');
      }
    }
  }

  async function loadRFC() {
    try {
      const res = await window.api.get('/api/rfc');
      const rfcs = Array.isArray(res) ? res : (res.data || []);
      const tbody = document.getElementById('tbody-rfc');
      if (!tbody) return;
      tbody.innerHTML = '';

      const isAdmin = window.currentRoleType === 'admin';

      rfcs.forEach((r) => {
        const tr = document.createElement('tr');
        const stClass = `status-${(r.estado || 'pendientecab').toLowerCase().replace(/\s+/g, '')}`;

        let actionsHtml = '<span style="font-size:11px; color:var(--text-muted);">Cerrado / Completado</span>';
        if (r.estado === 'Pendiente CAB') {
          actionsHtml = isAdmin
            ? `<div style="display:flex; gap:4px; flex-wrap:wrap;">
                 <button class="btn btn-primary btn-sm btn-rfc-status" data-id="${r.id}" data-estado="Aprobado CAB">Aprobar CAB</button>
                 <button class="btn btn-danger btn-sm btn-rfc-status" data-id="${r.id}" data-estado="Rechazado">Rechazar</button>
               </div>`
            : '<span style="font-size:11px; color:#92400E;">En espera de Jefatura CAB</span>';
        } else if (r.estado === 'Aprobado CAB') {
          actionsHtml = `
            <div style="display:flex; gap:4px; flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm btn-rfc-status" data-id="${r.id}" data-estado="Implementado">Implementar</button>
              <button class="btn btn-secondary btn-sm btn-rfc-status" data-id="${r.id}" data-estado="Revertido">Rollback</button>
            </div>
          `;
        }

        tr.innerHTML = `
          <td><strong style="color:var(--color-brand-primary-700); font-family:var(--font-family-mono);">${escapeHtml(r.codigo)}</strong></td>
          <td>
            <strong>${escapeHtml(r.titulo)}</strong><br>
            <span style="font-size:11px; color:var(--text-muted);">${escapeHtml(r.justificacion || '')}</span>
          </td>
          <td>${escapeHtml(r.ci_codigo ? `${r.ci_codigo} · ${r.ci_nombre}` : (r.ci_nombre || 'Infraestructura TI'))}</td>
          <td>Imp: <strong>${escapeHtml(r.impacto)}</strong> / Riesgo: <strong>${escapeHtml(r.riesgo)}</strong></td>
          <td><span class="badge badge-p2">${escapeHtml(r.prioridad)}</span></td>
          <td><span class="status-pill ${stClass}">${escapeHtml(r.estado)}</span></td>
          <td><span style="font-size:11px; color:var(--text-secondary);">${escapeHtml(r.plan_reversion || 'Rollback estándar')}</span></td>
          <td>${actionsHtml}</td>
        `;
        tbody.appendChild(tr);
      });

      document.querySelectorAll('.btn-rfc-status').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const estado = btn.getAttribute('data-estado');
          try {
            const resp = await window.api.patch(`/api/rfc/${id}/status`, {
              estado,
              resultado: `Cambio actualizado a '${estado}' desde consola CAB de ElectroDesk TI.`,
            });
            if (typeof window.showToast === 'function') {
              window.showToast(resp.message || `RFC actualizado a ${estado}.`, 'success');
            }
            loadRFC();
          } catch (err) {
            if (typeof window.showToast === 'function') {
              window.showToast(err.message || 'No se pudo actualizar el RFC.', 'error');
            }
          }
        });
      });
    } catch (err) {
      console.error('Error cargando RFC:', err);
      if (typeof window.showToast === 'function') {
        window.showToast('Error al cargar solicitudes de cambio (RFC).', 'error');
      }
    }
  }

  window.CmdbView = { load: loadCMDB };
  window.RfcView = { load: loadRFC };
})(window);
