/**
 * @file cmdb-rfc.view.js
 * @description Vista de CMDB (con Código de Barras y criticidad con punto semántico) y RFC (flujo Comité CAB).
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

    const tbody = document.getElementById('tbody-cmdb');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="9" class="state-loading">Cargando inventario CMDB...</td></tr>';
    }

    try {
      const res = await window.api.get('/api/cmdb', params);
      const items = Array.isArray(res) ? res : (res.data || []);
      if (!tbody) return;
      tbody.innerHTML = '';

      if (items.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="9" class="state-empty">
              <strong>Sin activos coincidentes</strong>
              No se encontraron elementos de configuración en la CMDB.
            </td>
          </tr>
        `;
        return;
      }

      items.forEach((ci) => {
        const tr = document.createElement('tr');
        const critDot = ci.criticidad === 'Alta' ? 'dot-alta' : ci.criticidad === 'Media' ? 'dot-media' : 'dot-baja';

        tr.innerHTML = `
          <td><span class="code-id">${escapeHtml(ci.codigo_activo)}</span></td>
          <td><span class="code-barcode">${escapeHtml(ci.codigo_barras || 'N/A')}</span></td>
          <td>
            <div style="font-weight:600; color:var(--text-primary);">${escapeHtml(ci.nombre)}</div>
            <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${escapeHtml(ci.descripcion || '')}</div>
          </td>
          <td>${escapeHtml(ci.tipo)}</td>
          <td><span class="dot-label"><span class="dot ${critDot}" aria-hidden="true"></span>${escapeHtml(ci.criticidad)}</span></td>
          <td>${escapeHtml(ci.ubicacion)}</td>
          <td>${escapeHtml(ci.responsable_nombre || 'Área TI')}</td>
          <td><span class="code-id" style="font-weight:600;">${ci.tickets_asociados || 0}</span></td>
          <td><span class="status-pill status-resuelto">${escapeHtml(ci.estado || 'Operativo')}</span></td>
        `;
        tbody.appendChild(tr);
      });
    } catch (err) {
      console.error('Error cargando CMDB:', err);
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="9" class="state-error"><strong>Error al cargar</strong>No se pudo obtener el inventario CMDB.</td></tr>';
      }
      if (typeof window.showToast === 'function') {
        window.showToast('Error al cargar el inventario CMDB.', 'error');
      }
    }
  }

  async function loadRFC() {
    const tbody = document.getElementById('tbody-rfc');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="8" class="state-loading">Cargando solicitudes de cambio...</td></tr>';
    }

    try {
      const res = await window.api.get('/api/rfc');
      const rfcs = Array.isArray(res) ? res : (res.data || []);
      if (!tbody) return;
      tbody.innerHTML = '';

      if (rfcs.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="8" class="state-empty">
              <strong>Sin solicitudes de cambio</strong>
              No hay registros RFC pendientes o históricos.
            </td>
          </tr>
        `;
        return;
      }

      const isAdmin = window.currentRoleType === 'admin';

      rfcs.forEach((r) => {
        const tr = document.createElement('tr');
        const stClass = `status-${(r.estado || 'pendientecab').toLowerCase().replace(/\s+/g, '')}`;
        const prioDot = r.prioridad === 'Alta' || r.prioridad === 'Crítica' ? 'dot-alta' : r.prioridad === 'Media' ? 'dot-media' : 'dot-baja';

        let actionsHtml = '<span style="font-size:12px; color:var(--text-muted);">Cerrado</span>';
        if (r.estado === 'Pendiente CAB') {
          actionsHtml = isAdmin
            ? `<div style="display:flex; gap:6px; flex-wrap:nowrap;">
                 <button type="button" class="btn btn-primary btn-sm btn-rfc-status" data-id="${r.id}" data-estado="Aprobado CAB">Aprobar</button>
                 <button type="button" class="btn btn-secondary btn-sm btn-rfc-status" data-id="${r.id}" data-estado="Rechazado">Rechazar</button>
               </div>`
            : '<span style="font-size:12px; color:var(--text-muted);">Pendiente Jefatura CAB</span>';
        } else if (r.estado === 'Aprobado CAB') {
          actionsHtml = `
            <div style="display:flex; gap:6px; flex-wrap:nowrap;">
              <button type="button" class="btn btn-primary btn-sm btn-rfc-status" data-id="${r.id}" data-estado="Implementado">Implementar</button>
              <button type="button" class="btn btn-secondary btn-sm btn-rfc-status" data-id="${r.id}" data-estado="Revertido">Rollback</button>
            </div>
          `;
        }

        tr.innerHTML = `
          <td><span class="code-id">${escapeHtml(r.codigo)}</span></td>
          <td>
            <div style="font-weight:600; color:var(--text-primary);">${escapeHtml(r.titulo)}</div>
            <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">${escapeHtml(r.justificacion || '')}</div>
          </td>
          <td>${escapeHtml(r.ci_codigo ? `${r.ci_codigo} · ${r.ci_nombre}` : (r.ci_nombre || 'Infraestructura TI'))}</td>
          <td style="white-space:nowrap;">Imp: <strong>${escapeHtml(r.impacto)}</strong> · Riesgo: <strong>${escapeHtml(r.riesgo)}</strong></td>
          <td><span class="dot-label"><span class="dot ${prioDot}" aria-hidden="true"></span>${escapeHtml(r.prioridad)}</span></td>
          <td><span class="status-pill ${stClass}">${escapeHtml(r.estado)}</span></td>
          <td style="font-size:12px; color:var(--text-secondary); max-width:260px;">${escapeHtml(r.plan_reversion || 'Rollback estándar')}</td>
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
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="8" class="state-error"><strong>Error al cargar</strong>No se pudieron cargar las solicitudes RFC.</td></tr>';
      }
      if (typeof window.showToast === 'function') {
        window.showToast('Error al cargar solicitudes de cambio (RFC).', 'error');
      }
    }
  }

  window.CmdbView = { load: loadCMDB };
  window.RfcView = { load: loadRFC };
})(window);
