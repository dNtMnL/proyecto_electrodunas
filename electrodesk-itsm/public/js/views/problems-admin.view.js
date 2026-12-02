/**
 * @file problems-admin.view.js
 * @description Vistas de Gestión de Problemas (RCA: 5 Porqués e Ishikawa) y Administración TI (Usuarios, Categorías, SLA).
 * @module client/views/problems-admin.view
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

  async function loadProblems() {
    try {
      const res = await window.api.get('/api/problems');
      const problems = res.data || [];
      const container = document.getElementById('problems-container');
      if (!container) return;
      container.innerHTML = '';

      if (problems.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:32px; color:var(--text-muted);">No existen problemas RCA registrados.</div>';
        return;
      }

      problems.forEach((p) => {
        const card = document.createElement('div');
        card.className = 'problem-card';
        const stClass = `status-${(p.estado || 'investigación').toLowerCase().replace(/\s+/g, '')}`;
        const whys = Array.isArray(p.cinco_porques) ? p.cinco_porques : [];

        const nextState = p.estado === 'Investigación'
          ? 'Causa Raíz Identificada'
          : p.estado === 'Causa Raíz Identificada'
            ? 'Error Conocido'
            : p.estado === 'Error Conocido'
              ? 'Resuelto'
              : null;

        card.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
            <div>
              <span style="font-size:11px; font-weight:700; color:var(--color-brand-accent-600); font-family:var(--font-family-mono);">
                ${escapeHtml(p.codigo)} · ${escapeHtml(p.categoria_nombre || 'General')} · ${p.incidentes_vinculados || 0} incidentes vinculados
              </span>
              <h3 style="font-size:16px; color:var(--color-brand-primary-700); margin-top:3px;">${escapeHtml(p.titulo)}</h3>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="status-pill ${stClass}">${escapeHtml(p.estado)}</span>
              ${nextState ? `<button class="btn btn-primary btn-sm btn-advance-problem" data-id="${p.id}" data-next="${nextState}">Avanzar a ${nextState}</button>` : ''}
            </div>
          </div>
          <p style="font-size:13px; color:var(--text-secondary); margin:8px 0;">${escapeHtml(p.descripcion)}</p>

          <div style="margin-top:10px;">
            <strong style="font-size:12px; color:var(--primary);">Análisis de Causa Raíz (5 Porqués):</strong>
            <ul class="five-whys-list">
              ${whys.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}
            </ul>
          </div>

          <div class="ishikawa-box">
            <strong>Diagrama de Ishikawa (Causas 6M):</strong> ${escapeHtml(p.causa_raiz_ishikawa)}
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:10px; font-size:12px;">
            <div style="background:#FEFCE8; border:1px solid #FEF08A; padding:10px; border-radius:6px;">
              <strong style="color:#854D0E;">Error Conocido / Workaround (${escapeHtml(p.kb_codigo || 'KEDB')}):</strong><br>
              ${escapeHtml(p.workaround_kedb || 'Pendiente de documentación')}
            </div>
            <div style="background:#ECFDF5; border:1px solid #A7F3D0; padding:10px; border-radius:6px;">
              <strong style="color:#065F46;">Acción Correctiva Definitiva:</strong><br>
              ${escapeHtml(p.accion_definitiva || 'En evaluación técnica')}
            </div>
          </div>

          <div style="font-size:11px; color:var(--text-muted); margin-top:10px; display:flex; justify-content:space-between;">
            <span>CI Afectado: <strong>${escapeHtml(p.ci_codigo ? `${p.ci_codigo} - ${p.ci_nombre}` : 'Múltiples')}</strong></span>
            <span>Responsable RCA: <strong>${escapeHtml(p.responsable_nombre || 'Especialista N2')}</strong></span>
          </div>
        `;
        container.appendChild(card);
      });

      document.querySelectorAll('.btn-advance-problem').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          const next = btn.getAttribute('data-next');
          try {
            const resp = await window.api.patch(`/api/problems/${id}/status`, { estado: next });
            window.showToast(resp.message || `Problema actualizado a ${next}.`, 'success');
            loadProblems();
          } catch (err) {
            window.showToast(err.message || 'Error al actualizar estado del problema.', 'error');
          }
        });
      });
    } catch (err) {
      console.error('Error cargando Problemas:', err);
      window.showToast('Error al cargar Gestión de Problemas.', 'error');
    }
  }

  async function loadAdmin() {
    await Promise.all([loadAdminUsers(), loadAdminSla(), loadAdminCategories()]);
  }

  async function loadAdminUsers() {
    try {
      const res = await window.api.get('/api/users', { include_inactive: '1' });
      const users = res.data || [];
      const tbody = document.getElementById('tbody-admin-users');
      if (!tbody) return;
      tbody.innerHTML = '';

      users.forEach((u) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><code>${escapeHtml(u.username)}</code></td>
          <td><strong>${escapeHtml(u.nombre_completo)}</strong><br><span style="font-size:11px;color:var(--text-muted);">${escapeHtml(u.email)}</span></td>
          <td><span class="badge badge-p3">${escapeHtml(u.rol_nombre || u.rol)}</span></td>
          <td>${escapeHtml(u.grupo_especialidad || 'General')}</td>
          <td>${escapeHtml(u.sede)}</td>
          <td><span class="status-pill ${u.activo ? 'status-resuelto' : 'status-rechazado'}">${u.activo ? 'Activo' : 'Revocado'}</span></td>
          <td>
            ${u.id !== 1 ? `<button class="btn btn-secondary btn-sm btn-toggle-user" data-id="${u.id}">${u.activo ? 'Revocar Acceso' : 'Reactivar'}</button>` : '<span style="font-size:11px;color:var(--text-muted);">Principal</span>'}
          </td>
        `;
        tbody.appendChild(tr);
      });

      document.querySelectorAll('.btn-toggle-user').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            const resp = await window.api.patch(`/api/users/${btn.getAttribute('data-id')}/toggle`, {});
            window.showToast(resp.message, 'success');
            loadAdminUsers();
          } catch (err) {
            window.showToast(err.message || 'Error actualizando usuario.', 'error');
          }
        });
      });
    } catch (err) {
      console.error('Error cargando usuarios admin:', err);
    }
  }

  async function loadAdminSla() {
    try {
      const res = await window.api.get('/api/sla/rules');
      const rules = res.data || [];
      const tbody = document.getElementById('tbody-admin-sla');
      if (!tbody) return;
      tbody.innerHTML = '';

      rules.forEach((r) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><span class="badge badge-${r.prioridad.toLowerCase()}">${escapeHtml(r.prioridad)}</span></td>
          <td><strong>${escapeHtml(r.tipo_ticket)}</strong></td>
          <td><input type="number" step="0.5" min="0.5" class="form-control sla-resp-${r.id}" value="${r.tiempo_respuesta_horas}" style="width:80px;padding:4px 8px;"></td>
          <td><input type="number" step="1" min="1" class="form-control sla-resol-${r.id}" value="${r.tiempo_resolucion_horas}" style="width:80px;padding:4px 8px;"></td>
          <td><input type="number" step="1" min="0" class="form-control sla-buf-${r.id}" value="${r.buffer_zona_alejada_horas}" style="width:80px;padding:4px 8px;"></td>
          <td style="font-size:11.5px; color:var(--text-secondary);">${escapeHtml(r.descripcion || '')}</td>
          <td><button class="btn btn-primary btn-sm btn-save-sla" data-id="${r.id}">Guardar</button></td>
        `;
        tbody.appendChild(tr);
      });

      document.querySelectorAll('.btn-save-sla').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          try {
            const resp = await window.api.patch(`/api/sla/rules/${id}`, {
              tiempo_respuesta_horas: Number(document.querySelector(`.sla-resp-${id}`).value),
              tiempo_resolucion_horas: Number(document.querySelector(`.sla-resol-${id}`).value),
              buffer_zona_alejada_horas: Number(document.querySelector(`.sla-buf-${id}`).value),
            });
            window.showToast(resp.message, 'success');
          } catch (err) {
            window.showToast(err.message || 'Error guardando regla SLA.', 'error');
          }
        });
      });
    } catch (err) {
      console.error('Error cargando SLA admin:', err);
    }
  }

  async function loadAdminCategories() {
    try {
      const res = await window.api.get('/api/categories');
      const cats = res.data || [];
      const tbody = document.getElementById('tbody-admin-categories');
      if (!tbody) return;
      tbody.innerHTML = '';

      cats.forEach((c) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><code>${escapeHtml(c.codigo)}</code></td>
          <td><strong>${escapeHtml(c.nombre)}</strong></td>
          <td><span class="badge badge-p4">${escapeHtml(c.tipo)}</span></td>
          <td style="font-size:12px; color:var(--text-secondary);">${escapeHtml(c.descripcion || '')}</td>
        `;
        tbody.appendChild(tr);
      });
    } catch (err) {
      console.error('Error cargando categorías admin:', err);
    }
  }

  window.ProblemsView = { load: loadProblems };
  window.AdminView = { load: loadAdmin };
})(window);
