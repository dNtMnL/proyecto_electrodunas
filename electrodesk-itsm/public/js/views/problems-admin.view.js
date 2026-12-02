/**
 * @file problems-admin.view.js
 * @description Vistas de Gestión de Problemas (Acordeón RCA: 5 Porqués e Ishikawa) y Administración TI (Usuarios, Categorías, SLA).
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

  function extractRootCauseLine(problem, whys) {
    if (whys.length > 0) {
      return whys[whys.length - 1].replace(/^\d+\.\s*/, '');
    }
    return problem.causa_raiz_ishikawa || problem.descripcion || 'En investigación';
  }

  async function loadProblems() {
    const container = document.getElementById('problems-container');
    if (container) {
      container.innerHTML = '<div class="state-loading">Cargando registros de problemas RCA...</div>';
    }

    try {
      const res = await window.api.get('/api/problems');
      const problems = res.data || [];
      if (!container) return;
      container.innerHTML = '';

      const meta = document.getElementById('problems-count-meta');
      if (meta) {
        meta.innerText = `${problems.length} ${problems.length === 1 ? 'problema registrado' : 'problemas registrados'} · Haga clic en una fila para desplegar el análisis RCA.`;
      }

      if (problems.length === 0) {
        container.innerHTML = `
          <div class="state-empty">
            <strong>Sin problemas RCA registrados</strong>
            Utilice "+ Registrar Problema RCA" para documentar análisis de incidentes recurrentes.
          </div>
        `;
        return;
      }

      problems.forEach((p, idx) => {
        const item = document.createElement('div');
        item.className = 'rca-accordion';
        const stClass = `status-${(p.estado || 'investigación').toLowerCase().replace(/\s+/g, '')}`;
        const whys = Array.isArray(p.cinco_porques) ? p.cinco_porques : [];
        const rootSummary = extractRootCauseLine(p, whys);

        const nextState = p.estado === 'Investigación'
          ? 'Causa Raíz Identificada'
          : p.estado === 'Causa Raíz Identificada'
            ? 'Error Conocido'
            : p.estado === 'Error Conocido'
              ? 'Resuelto'
              : null;

        item.innerHTML = `
          <button type="button" class="rca-accordion-header" aria-expanded="false">
            <span class="rca-chevron" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            </span>
            <span class="code-id">${escapeHtml(p.codigo)}</span>
            <span class="rca-title-summary" title="${escapeHtml(p.titulo)}">${escapeHtml(p.titulo)}</span>
            <span class="rca-root-summary" title="${escapeHtml(rootSummary)}">${escapeHtml(rootSummary)}</span>
            <span class="status-pill ${stClass}">${escapeHtml(p.estado)}</span>
          </button>

          <div class="rca-accordion-body">
            <div class="rca-meta-bar">
              <div>
                <span>${escapeHtml(p.categoria_nombre || 'General')}</span> ·
                <strong>${p.incidentes_vinculados || 0}</strong> incidentes vinculados ·
                CI: <strong>${escapeHtml(p.ci_codigo ? `${p.ci_codigo} - ${p.ci_nombre}` : 'Múltiples')}</strong> ·
                Responsable: <strong>${escapeHtml(p.responsable_nombre || 'Especialista N2')}</strong>
              </div>
              ${nextState ? `<button type="button" class="btn btn-secondary btn-sm btn-advance-problem" data-id="${p.id}" data-next="${nextState}">Avanzar a ${nextState}</button>` : ''}
            </div>

            <p class="rca-desc">${escapeHtml(p.descripcion)}</p>

            <div class="rca-section-label">Análisis de los 5 Porqués</div>
            <ol class="five-whys-steps">
              ${whys.map((w, i) => `
                <li class="five-whys-step">
                  <span class="five-whys-num">${i + 1}</span>
                  <span>${escapeHtml(w.replace(/^\d+\.\s*/, ''))}</span>
                </li>
              `).join('')}
            </ol>

            <div class="ishikawa-box">
              <strong style="color:var(--text-primary);">Diagrama de Ishikawa (6M):</strong> ${escapeHtml(p.causa_raiz_ishikawa)}
            </div>

            <div class="rca-two-blocks">
              <div class="rca-block">
                <div class="rca-block-title">Error Conocido / Workaround (${escapeHtml(p.kb_codigo || 'KEDB')})</div>
                <div>${escapeHtml(p.workaround_kedb || 'Pendiente de documentación')}</div>
              </div>
              <div class="rca-block">
                <div class="rca-block-title">Acción Correctiva Definitiva</div>
                <div>${escapeHtml(p.accion_definitiva || 'En evaluación técnica')}</div>
              </div>
            </div>
          </div>
        `;

        const headerBtn = item.querySelector('.rca-accordion-header');
        headerBtn.addEventListener('click', () => {
          const isOpen = item.classList.toggle('is-open');
          headerBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });

        // Dejar el primer problema colapsado por defecto para vista limpia de escaneo
        if (idx < 0) item.classList.add('is-open');

        container.appendChild(item);
      });

      document.querySelectorAll('.btn-advance-problem').forEach((btn) => {
        btn.addEventListener('click', async (ev) => {
          ev.stopPropagation();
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
      if (container) {
        container.innerHTML = '<div class="state-error"><strong>Error al cargar</strong>No se pudieron cargar los problemas RCA.</div>';
      }
      window.showToast('Error al cargar Gestión de Problemas.', 'error');
    }
  }

  async function loadAdmin() {
    await Promise.all([loadAdminUsers(), loadAdminSla(), loadAdminCategories()]);
  }

  async function loadAdminUsers() {
    const tbody = document.getElementById('tbody-admin-users');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="7" class="state-loading">Cargando cuentas RBAC...</td></tr>';
    }
    try {
      const res = await window.api.get('/api/users', { include_inactive: '1' });
      const users = res.data || [];
      if (!tbody) return;
      tbody.innerHTML = '';

      if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="state-empty"><strong>Sin usuarios</strong>No existen cuentas registradas.</td></tr>';
        return;
      }

      users.forEach((u) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><span class="code-id">${escapeHtml(u.username)}</span></td>
          <td>
            <div style="font-weight:600; color:var(--text-primary);">${escapeHtml(u.nombre_completo)}</div>
            <div style="font-size:12px; color:var(--text-muted);">${escapeHtml(u.email)}</div>
          </td>
          <td><span style="font-size:12.5px; color:var(--text-secondary);">${escapeHtml(u.rol_nombre || u.rol)}</span></td>
          <td>${escapeHtml(u.grupo_especialidad || 'General')}</td>
          <td>${escapeHtml(u.sede)}</td>
          <td><span class="status-pill ${u.activo ? 'status-resuelto' : 'status-rechazado'}">${u.activo ? 'Activo' : 'Revocado'}</span></td>
          <td>
            ${u.id !== 1
              ? `<button type="button" class="btn-text-action ${u.activo ? 'is-destructive' : ''} btn-toggle-user" data-id="${u.id}">${u.activo ? 'Revocar acceso' : 'Reactivar'}</button>`
              : '<span style="font-size:12px; color:var(--text-muted);">Principal</span>'}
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
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="7" class="state-error"><strong>Error al cargar</strong>No se pudo consultar la lista de usuarios.</td></tr>';
      }
    }
  }

  async function loadAdminSla() {
    const tbody = document.getElementById('tbody-admin-sla');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="7" class="state-loading">Cargando políticas SLA...</td></tr>';
    }
    try {
      const res = await window.api.get('/api/sla/rules');
      const rules = res.data || [];
      if (!tbody) return;
      tbody.innerHTML = '';

      if (rules.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="state-empty"><strong>Sin reglas SLA</strong>No existen políticas configuradas.</td></tr>';
        return;
      }

      rules.forEach((r) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><span class="badge badge-${r.prioridad.toLowerCase()}">${escapeHtml(r.prioridad)}</span></td>
          <td><span class="tag-neutral">${escapeHtml(r.tipo_ticket)}</span></td>
          <td><input type="number" step="0.5" min="0.5" class="form-control sla-num-input sla-resp-${r.id}" value="${r.tiempo_respuesta_horas}" aria-label="Horas de respuesta ${r.prioridad} ${r.tipo_ticket}"></td>
          <td><input type="number" step="1" min="1" class="form-control sla-num-input sla-resol-${r.id}" value="${r.tiempo_resolucion_horas}" aria-label="Horas de resolución ${r.prioridad} ${r.tipo_ticket}"></td>
          <td><input type="number" step="1" min="0" class="form-control sla-num-input sla-buf-${r.id}" value="${r.buffer_zona_alejada_horas}" aria-label="Buffer remoto ${r.prioridad} ${r.tipo_ticket}"></td>
          <td style="font-size:12px; color:var(--text-secondary);">${escapeHtml(r.descripcion || '')}</td>
          <td><button type="button" class="btn btn-secondary btn-sm btn-save-sla" data-id="${r.id}">Guardar</button></td>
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
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="7" class="state-error"><strong>Error al cargar</strong>No se pudieron cargar las políticas SLA.</td></tr>';
      }
    }
  }

  async function loadAdminCategories() {
    const tbody = document.getElementById('tbody-admin-categories');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="4" class="state-loading">Cargando categorías...</td></tr>';
    }
    try {
      const res = await window.api.get('/api/categories');
      const cats = res.data || [];
      if (!tbody) return;
      tbody.innerHTML = '';

      if (cats.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="state-empty"><strong>Sin categorías</strong>Agregue categorías al catálogo de servicios.</td></tr>';
        return;
      }

      cats.forEach((c) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><span class="code-id">${escapeHtml(c.codigo)}</span></td>
          <td style="font-weight:600; color:var(--text-primary);">${escapeHtml(c.nombre)}</td>
          <td><span class="tag-neutral">${escapeHtml(c.tipo)}</span></td>
          <td style="font-size:12.5px; color:var(--text-secondary);">${escapeHtml(c.descripcion || '')}</td>
        `;
        tbody.appendChild(tr);
      });
    } catch (err) {
      console.error('Error cargando categorías admin:', err);
      if (tbody) {
        tbody.innerHTML = '<tr><td colspan="4" class="state-error"><strong>Error al cargar</strong>No se pudieron cargar las categorías.</td></tr>';
      }
    }
  }

  window.ProblemsView = { load: loadProblems };
  window.AdminView = { load: loadAdmin };
})(window);
