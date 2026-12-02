/**
 * @file tickets.view.js
 * @description Vista y controlador de la Mesa de Tickets (SPOC).
 *              Filas clicables, indicador SLA delgado con porcentaje, Checklist RF08 y bitácora colapsable.
 * @module client/views/tickets.view
 */

(function (window) {
  'use strict';

  let currentTicketId = null;

  function escapeHtml(text) {
    if (!text) return '';
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  async function loadTickets() {
    const search = (document.getElementById('filter-search')?.value || '').trim();
    const tipo = document.getElementById('filter-tipo')?.value || '';
    const prioridad = document.getElementById('filter-prioridad')?.value || '';
    const estado = document.getElementById('filter-estado')?.value || '';

    const params = {};
    if (search) params.search = search;
    if (tipo) params.tipo = tipo;
    if (prioridad) params.prioridad = prioridad;
    if (estado) params.estado = estado;

    const role = window.currentRoleType || 'admin';
    const userId = window.activeUserId || 1;

    if (role === 'usuario') {
      params.solicitante_id = userId;
    } else if (role === 'especialista_n2') {
      params.nivel_escalamiento = 'N2';
    } else if (role === 'proveedor_n3') {
      params.nivel_escalamiento = 'N3';
    }

    const tbody = document.getElementById('tbody-tickets');
    if (tbody) {
      tbody.innerHTML = `
        <tr class="is-empty-row">
          <td colspan="8" class="state-loading is-empty-cell">Cargando tickets...</td>
        </tr>
      `;
    }

    try {
      const res = await window.api.get('/api/tickets', params);
      const tickets = Array.isArray(res) ? res : (res.data || []);
      if (!tbody) return;
      tbody.innerHTML = '';

      if (tickets.length === 0) {
        tbody.innerHTML = `
          <tr class="is-empty-row">
            <td colspan="8" class="state-empty is-empty-cell">
              <strong>Sin resultados</strong>
              No se encontraron tickets con los filtros aplicados para este perfil.
            </td>
          </tr>
        `;
        return;
      }

      tickets.forEach((t) => {
        const tr = document.createElement('tr');
        tr.className = 'is-clickable';
        tr.setAttribute('data-id', t.id);
        tr.setAttribute('tabindex', '0');
        tr.setAttribute('role', 'button');
        tr.setAttribute('aria-label', `Abrir ticket ${t.codigo}: ${t.titulo}`);

        const prioClass = `badge-${(t.prioridad || 'p4').toLowerCase()}`;
        const estadoClass = `status-${(t.estado || 'nuevo').toLowerCase().replace(/\s+/g, '')}`;
        const tipoTag = t.tipo === 'SOLICITUD' ? 'REQ' : 'INC';

        const slaEval = t.sla_eval || {};
        const rawPct = typeof slaEval.porcentajeConsumido === 'number'
          ? Math.round(slaEval.porcentajeConsumido)
          : 0;
        const barPct = Math.min(100, Math.max(4, rawPct));

        let meterState = 'is-green';
        let meterLabel = 'En plazo';
        let meterPctText = `${rawPct}%`;
        let meterBarWidth = barPct;

        if (t.sla_pausado) {
          meterState = 'is-paused';
          meterLabel = 'Pausado';
          meterPctText = `${rawPct}%`;
        } else if (t.estado === 'Resuelto' || t.estado === 'Cerrado') {
          const ok = slaEval.cumplido !== false;
          meterState = ok ? 'is-green' : 'is-red';
          meterLabel = ok ? 'Cumplido' : 'Incumplido';
          meterPctText = ok ? 'OK' : '100%';
          meterBarWidth = 100;
        } else if (slaEval.semaforo === 'red' || slaEval.vencido) {
          meterState = 'is-red';
          meterLabel = 'Incumplido';
          meterPctText = `${Math.max(100, rawPct)}%`;
          meterBarWidth = 100;
        } else if (slaEval.semaforo === 'orange') {
          meterState = 'is-orange';
          meterLabel = 'Por vencer';
          meterPctText = `${rawPct}%`;
        }

        const responsable = t.asignado_nombre || t.solicitante_nombre || 'Mesa N1';
        const csatHint = role === 'usuario' && t.estado === 'Resuelto'
          ? '<span class="csat-inline-cta">Validar CSAT →</span>'
          : '';

        tr.innerHTML = `
          <td data-label="Código"><span class="code-id">${escapeHtml(t.codigo)}</span></td>
          <td class="ticket-title-cell">
            <div class="ticket-title-main" title="${escapeHtml(t.titulo)}">${escapeHtml(t.titulo)}${csatHint}</div>
            <div class="ticket-title-meta" title="${escapeHtml(t.categoria_nombre || 'General')} · ${escapeHtml(responsable)}">
              ${escapeHtml(t.categoria_nombre || 'General')} · ${escapeHtml(responsable)}
            </div>
          </td>
          <td data-label="Tipo"><span class="tag-neutral">${tipoTag}</span></td>
          <td data-label="Prioridad"><span class="badge ${prioClass}">${escapeHtml(t.prioridad)}</span></td>
          <td data-label="Sede">
            <span>${escapeHtml(t.sede_incidente)}${t.es_zona_alejada ? '<span class="remote-tag">+24h</span>' : ''}</span>
          </td>
          <td data-label="Estado"><span class="status-pill ${estadoClass}">${escapeHtml(t.estado)}</span></td>
          <td data-label="Nivel"><span class="code-id" style="font-weight:500;">${escapeHtml(t.nivel_escalamiento)}</span></td>
          <td data-label="SLA">
            <div class="sla-meter ${meterState}" title="${escapeHtml(slaEval.label || meterLabel)}">
              <div class="sla-meter-head">
                <span class="sla-meter-label">${escapeHtml(meterLabel)}</span>
                <span class="sla-meter-pct">${escapeHtml(meterPctText)}</span>
              </div>
              <div class="sla-meter-track">
                <div class="sla-meter-fill" style="width:${meterBarWidth}%;"></div>
              </div>
            </div>
          </td>
        `;

        tr.addEventListener('click', () => openTicketDetail(t.id));
        tr.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            openTicketDetail(t.id);
          }
        });

        tbody.appendChild(tr);
      });
    } catch (err) {
      console.error('Error al listar tickets:', err);
      if (tbody) {
        tbody.innerHTML = `
          <tr class="is-empty-row">
            <td colspan="8" class="state-error is-empty-cell">
              <strong>Error de conexión</strong>
              No se pudieron cargar los tickets. Intente actualizar nuevamente.
            </td>
          </tr>
        `;
      }
      if (typeof window.showToast === 'function') {
        window.showToast('Error al conectar con la mesa de tickets.', 'error');
      }
    }
  }

  async function openTicketDetail(id) {
    currentTicketId = id;
    window.currentTicketId = id;

    try {
      const res = await window.api.get(`/api/tickets/${id}`);
      const t = res.data || res.ticket;
      if (!t) {
        if (typeof window.showToast === 'function') window.showToast('Ticket no encontrado.', 'error');
        return;
      }

      document.getElementById('dt-codigo-titulo').innerText = `${t.codigo} · ${t.titulo}`;
      document.getElementById('dt-tipo-sede').innerText = `${t.tipo} · ${t.sede_incidente}${t.es_zona_alejada ? ' (Zona alejada · +24 h buffer SLA)' : ''}`;
      document.getElementById('dt-titulo').innerText = t.titulo;
      document.getElementById('dt-descripcion').innerText = t.descripcion;
      document.getElementById('dt-solicitante').innerText = `${t.solicitante_nombre || 'Colaborador'} (${t.solicitante_sede || 'Electro Dunas'})`;
      document.getElementById('dt-asignado').innerText = t.asignado_nombre || 'Sin asignar (Cola Mesa N1)';
      document.getElementById('dt-ci').innerText = t.ci_codigo
        ? `${t.ci_codigo} · ${t.ci_nombre}${t.ci_codigo_barras ? ` [${t.ci_codigo_barras}]` : ''}`
        : 'Sin activo vinculado';
      document.getElementById('dt-nivel').innerText = `${t.nivel_escalamiento}${t.proveedor_escalado ? ` → ${t.proveedor_escalado}` : ''}`;
      document.getElementById('dt-fecha-creacion').innerText = t.created_at || '--';
      document.getElementById('dt-fecha-limite').innerText = t.fecha_limite_resolucion || 'No definida';

      // Solución / CSAT si existe
      const solBox = document.getElementById('dt-solution-box');
      if (t.solucion_aplicada) {
        solBox.style.display = 'block';
        solBox.innerHTML = `
          <div><strong>Solución aplicada:</strong> ${escapeHtml(t.solucion_aplicada)}</div>
          ${t.material_real_utilizado ? `<div style="margin-top:4px;"><strong>Material real utilizado:</strong> ${escapeHtml(t.material_real_utilizado)}</div>` : ''}
          ${t.puntuacion_satisfaccion ? `<div style="margin-top:4px;"><strong>Calificación CSAT:</strong> ${t.puntuacion_satisfaccion} / 5 ${t.comentario_satisfaccion ? `— "${escapeHtml(t.comentario_satisfaccion)}"` : ''}</div>` : ''}
        `;
      } else {
        solBox.style.display = 'none';
      }

      // Checklist RF08 Verificado
      const chkBox = document.getElementById('dt-checklist-box');
      if (t.checklist && Array.isArray(t.checklist.items) && t.checklist.items.length > 0) {
        chkBox.style.display = 'block';
        chkBox.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
            <strong style="color:var(--sla-ok);">RF08 · Checklist ${escapeHtml(t.checklist.tipo_tension)} verificado (${t.checklist.total_items}/6 · ${escapeHtml(t.checklist.kb_sugerido || 'KB-RED-001')})</strong>
            <span class="tag-neutral" style="color:var(--sla-ok); border-color:var(--sla-ok-border); background:#FFFFFF;">Kit Contingencia OK</span>
          </div>
          <div class="checklist-verified-grid">
            ${t.checklist.items.map((it) => `
              <div style="display:flex; align-items:center; gap:6px;">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
                <span>${escapeHtml(it)}</span>
              </div>
            `).join('')}
          </div>
        `;
      } else {
        chkBox.style.display = 'none';
      }

      // Badges de estado y prioridad
      const badgeEstado = document.getElementById('dt-badge-estado');
      badgeEstado.innerText = t.estado;
      badgeEstado.className = `status-pill status-${t.estado.toLowerCase().replace(/\s+/g, '')}`;

      const badgePrio = document.getElementById('dt-badge-prioridad');
      badgePrio.innerText = t.prioridad;
      badgePrio.className = `badge badge-${t.prioridad.toLowerCase()}`;

      // Barra y Semáforo SLA
      const pauseNotice = document.getElementById('dt-sla-pause-notice');
      const slaText = document.getElementById('dt-sla-text');
      const slaBar = document.getElementById('dt-sla-bar');
      const evalData = t.sla_eval || {};
      const pct = Math.min(100, Math.max(4, Math.round(evalData.porcentajeConsumido || 10)));

      slaBar.style.width = `${pct}%`;

      if (t.sla_pausado) {
        pauseNotice.style.display = 'block';
        slaText.innerText = `${evalData.label || 'SLA Pausado'} (${pct}%)`;
        slaBar.style.background = 'var(--sla-paused-bar)';
      } else {
        pauseNotice.style.display = 'none';
        slaText.innerText = evalData.label || 'Dentro del SLA';
        if (evalData.semaforo === 'red') slaBar.style.background = 'var(--sla-breach-bar)';
        else if (evalData.semaforo === 'orange') slaBar.style.background = 'var(--sla-warn-bar)';
        else slaBar.style.background = 'var(--sla-ok-bar)';
      }

      // Control dinámico de acciones: UNA acción principal según estado y resto secundarias
      const role = window.currentRoleType || 'admin';
      const actionsPanel = document.getElementById('dt-actions-panel');
      const btnAssign = document.getElementById('btn-action-assign');
      const btnPauseUser = document.getElementById('btn-action-pause-user');
      const btnPauseMat = document.getElementById('btn-action-pause-material');
      const btnResume = document.getElementById('btn-action-resume');
      const btnEscalate = document.getElementById('btn-action-escalate');
      const btnResolve = document.getElementById('btn-action-resolve');
      const btnClose = document.getElementById('btn-action-close');

      const allBtns = [btnAssign, btnPauseUser, btnPauseMat, btnResume, btnEscalate, btnResolve, btnClose];
      allBtns.forEach((b) => {
        if (!b) return;
        b.style.display = 'none';
        b.className = 'btn btn-secondary btn-sm';
      });
      if (actionsPanel) actionsPanel.style.display = '';

      const setPrimary = (btn) => {
        if (btn) btn.className = 'btn btn-primary btn-sm';
      };

      if (t.estado === 'Cerrado' || t.estado === 'Cancelado') {
        if (actionsPanel) actionsPanel.style.display = 'none';
      } else if (role === 'usuario') {
        if (t.estado === 'Resuelto') {
          if (btnClose) {
            btnClose.style.display = 'inline-flex';
            setPrimary(btnClose);
          }
        } else {
          if (actionsPanel) actionsPanel.style.display = 'none';
        }
      } else if (role === 'proveedor_n3') {
        if (t.estado !== 'Resuelto' && btnResolve) {
          btnResolve.style.display = 'inline-flex';
          setPrimary(btnResolve);
        } else if (actionsPanel) {
          actionsPanel.style.display = 'none';
        }
      } else {
        // admin, agente_n1, especialista_n2
        if (t.estado !== 'Resuelto') {
          if ((role === 'admin' || role === 'agente_n1') && btnAssign) btnAssign.style.display = 'inline-flex';
          if (t.sla_pausado) {
            if (btnResume) btnResume.style.display = 'inline-flex';
          } else {
            if (btnPauseMat) btnPauseMat.style.display = 'inline-flex';
            if (btnPauseUser) btnPauseUser.style.display = 'inline-flex';
          }
          if (btnEscalate) btnEscalate.style.display = 'inline-flex';
          if (btnResolve) btnResolve.style.display = 'inline-flex';

          // Jerarquía: exactamente 1 acción principal según estado
          if (t.sla_pausado) {
            setPrimary(btnResume);
          } else if (!t.asignado_a_id && (role === 'admin' || role === 'agente_n1')) {
            setPrimary(btnAssign);
          } else {
            setPrimary(btnResolve);
          }
        }
        if ((t.estado === 'Resuelto' || role === 'admin') && btnClose) {
          btnClose.style.display = 'inline-flex';
          if (t.estado === 'Resuelto') setPrimary(btnClose);
        }
      }

      // Bitácora Inmutable Colapsable (colapsada al abrir para vista limpia)
      const detailsEl = document.getElementById('dt-audit-details');
      if (detailsEl) detailsEl.open = false;

      const timeline = document.getElementById('dt-timeline');
      timeline.innerHTML = '';
      const historyList = t.historial || [];
      const countEl = document.getElementById('dt-timeline-count');
      if (countEl) countEl.innerText = `(${historyList.length} ${historyList.length === 1 ? 'evento' : 'eventos'})`;

      if (historyList.length === 0) {
        timeline.innerHTML = '<div class="state-empty" style="padding:16px;">Sin eventos registrados en la bitácora.</div>';
      } else {
        historyList.forEach((h) => {
          const item = document.createElement('div');
          item.className = 'timeline-item';
          item.innerHTML = `
            <div class="timeline-dot"></div>
            <div class="timeline-content">
              <div class="timeline-header">
                <span class="timeline-user"><strong>${escapeHtml(h.usuario_nombre || 'Sistema')}</strong> · ${escapeHtml(h.usuario_rol_nombre || h.usuario_rol || 'TI')} · ${escapeHtml(h.accion)}</span>
                <span class="timeline-time">${escapeHtml(h.created_at)}</span>
              </div>
              <div class="timeline-body">${escapeHtml(h.comentario || '')}</div>
              ${h.estado_nuevo ? `<div class="timeline-state">Estado resultante: <strong style="color:var(--text-primary);">${escapeHtml(h.estado_nuevo)}</strong></div>` : ''}
            </div>
          `;
          timeline.appendChild(item);
        });
      }

      document.getElementById('modal-detail-ticket').classList.add('active');
    } catch (err) {
      console.error('Error abriendo detalle:', err);
      if (typeof window.showToast === 'function') {
        window.showToast('No se pudo cargar el detalle del ticket.', 'error');
      }
    }
  }

  window.TicketsView = {
    load: loadTickets,
    openDetail: openTicketDetail,
    getCurrentTicketId: () => currentTicketId,
  };
})(window);
