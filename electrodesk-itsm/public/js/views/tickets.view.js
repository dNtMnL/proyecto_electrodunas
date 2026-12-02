/**
 * @file tickets.view.js
 * @description Vista y controlador de la Mesa de Tickets (SPOC).
 *              9 columnas alineadas, semáforo SLA en vivo, Checklist RF08 verificado y bitácora inmutable.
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

    try {
      const res = await window.api.get('/api/tickets', params);
      const tickets = Array.isArray(res) ? res : (res.data || []);
      const tbody = document.getElementById('tbody-tickets');
      if (!tbody) return;
      tbody.innerHTML = '';

      if (tickets.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="9" style="text-align:center; padding:36px 20px; color:var(--text-muted);">
              No se encontraron tickets con los filtros aplicados para este perfil.
            </td>
          </tr>
        `;
        return;
      }

      tickets.forEach((t) => {
        const tr = document.createElement('tr');
        const prioClass = `badge-${(t.prioridad || 'p4').toLowerCase()}`;
        const estadoClass = `status-${(t.estado || 'nuevo').toLowerCase().replace(/\s+/g, '')}`;
        const tipoBadge = t.tipo === 'SOLICITUD'
          ? '<span class="badge" style="background:#EFF6FF;color:#1E40AF;border:1px solid #BFDBFE;">REQ</span>'
          : '<span class="badge" style="background:#FEF2F2;color:#991B1B;border:1px solid #FECACA;">INC</span>';

        const slaEval = t.sla_eval || {};
        let dotColor = 'sla-green';
        let slaText = slaEval.label || 'Dentro del SLA';

        if (t.sla_pausado) {
          dotColor = 'sla-paused';
          slaText = 'SLA Pausado';
        } else if (t.estado === 'Resuelto' || t.estado === 'Cerrado') {
          dotColor = slaEval.cumplido !== false ? 'sla-green' : 'sla-red';
          slaText = slaEval.cumplido !== false ? 'SLA Cumplido' : 'SLA incumplido';
        } else if (slaEval.semaforo === 'red' || slaEval.vencido) {
          dotColor = 'sla-red';
        } else if (slaEval.semaforo === 'orange') {
          dotColor = 'sla-orange';
        }

        let actionBtnHtml = `<button class="btn btn-secondary btn-sm btn-view-ticket" data-id="${t.id}">Gestionar</button>`;
        if (role === 'usuario') {
          actionBtnHtml = t.estado === 'Resuelto'
            ? `<button class="btn btn-primary btn-sm btn-view-ticket" data-id="${t.id}">Validar / CSAT</button>`
            : `<button class="btn btn-secondary btn-sm btn-view-ticket" data-id="${t.id}">Ver Estado</button>`;
        }

        tr.innerHTML = `
          <td><strong style="color:var(--color-brand-primary-700); font-family:var(--font-family-mono); font-size:12px;">${escapeHtml(t.codigo)}</strong></td>
          <td>
            <div style="font-weight:600; color:var(--text-primary); font-size:13px;">${escapeHtml(t.titulo)}</div>
            <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">
              ${escapeHtml(t.categoria_nombre || 'General')} · ${escapeHtml(t.solicitante_nombre || 'Colaborador')}
            </div>
          </td>
          <td>${tipoBadge}</td>
          <td><span class="badge ${prioClass}">${escapeHtml(t.prioridad)}</span></td>
          <td>${escapeHtml(t.sede_incidente)} ${t.es_zona_alejada ? '<span style="font-size:10px; color:#C44B15; font-weight:700;">(+24h)</span>' : ''}</td>
          <td><span class="status-pill ${estadoClass}">${escapeHtml(t.estado)}</span></td>
          <td><span style="font-size:12px; font-weight:700;">${escapeHtml(t.nivel_escalamiento)}</span></td>
          <td>
            <div class="sla-indicator">
              <span class="sla-dot ${dotColor}"></span>
              <span style="font-size:11px; font-weight:600;">${escapeHtml(slaText)}</span>
            </div>
          </td>
          <td>${actionBtnHtml}</td>
        `;

        tbody.appendChild(tr);
      });

      document.querySelectorAll('.btn-view-ticket').forEach((btn) => {
        btn.addEventListener('click', () => {
          openTicketDetail(btn.getAttribute('data-id'));
        });
      });
    } catch (err) {
      console.error('Error al listar tickets:', err);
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

      document.getElementById('dt-codigo-titulo').innerText = `${t.codigo}: ${t.titulo}`;
      document.getElementById('dt-tipo-sede').innerText = `${t.tipo} · ${t.sede_incidente}${t.es_zona_alejada ? ' (Zona Alejada · +24h buffer SLA)' : ''}`;
      document.getElementById('dt-titulo').innerText = t.titulo;
      document.getElementById('dt-descripcion').innerText = t.descripcion;
      document.getElementById('dt-solicitante').innerText = `${t.solicitante_nombre || 'Colaborador'} (${t.solicitante_sede || 'Electro Dunas'})`;
      document.getElementById('dt-asignado').innerText = t.asignado_nombre || 'Sin asignar (Cola Mesa N1)';
      document.getElementById('dt-ci').innerText = t.ci_codigo
        ? `${t.ci_codigo} - ${t.ci_nombre}${t.ci_codigo_barras ? ` [CB: ${t.ci_codigo_barras}]` : ''}`
        : 'Sin activo vinculado';
      document.getElementById('dt-nivel').innerText = `${t.nivel_escalamiento}${t.proveedor_escalado ? ` → ${t.proveedor_escalado}` : ''}`;
      document.getElementById('dt-fecha-creacion').innerText = t.created_at || '--';
      document.getElementById('dt-fecha-limite').innerText = t.fecha_limite_resolucion || 'No definida';

      // Solución / CSAT si existe
      const solBox = document.getElementById('dt-solution-box');
      if (t.solucion_aplicada) {
        solBox.style.display = 'block';
        solBox.innerHTML = `
          <strong>✔ Solución Aplicada:</strong> ${escapeHtml(t.solucion_aplicada)}
          ${t.material_real_utilizado ? `<br><strong>Material real utilizado:</strong> ${escapeHtml(t.material_real_utilizado)}` : ''}
          ${t.puntuacion_satisfaccion ? `<br><strong>Calificación CSAT:</strong> ${'★'.repeat(t.puntuacion_satisfaccion)} (${t.puntuacion_satisfaccion}/5) ${t.comentario_satisfaccion ? `— "${escapeHtml(t.comentario_satisfaccion)}"` : ''}` : ''}
        `;
      } else {
        solBox.style.display = 'none';
      }

      // Checklist RF08 Verificado
      const chkBox = document.getElementById('dt-checklist-box');
      if (t.checklist && Array.isArray(t.checklist.items) && t.checklist.items.length > 0) {
        chkBox.style.display = 'block';
        chkBox.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <strong style="color:#065F46;">✔ RF08 · Checklist de Materiales ${escapeHtml(t.checklist.tipo_tension)} Verificado (${t.checklist.total_items}/6 ítems · ${escapeHtml(t.checklist.kb_sugerido || 'KB-RED-001')})</strong>
            <span class="badge badge-p4">Kit Contingencia OK</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:4px; color:#064E3B;">
            ${t.checklist.items.map((it) => `<div>✓ ${escapeHtml(it)}</div>`).join('')}
          </div>
        `;
      } else {
        chkBox.style.display = 'none';
      }

      // Badges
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
      const pct = Math.min(100, Math.max(5, evalData.porcentajeConsumido || 10));

      slaBar.style.width = `${pct}%`;

      if (t.sla_pausado) {
        pauseNotice.style.display = 'block';
        slaText.innerText = `${evalData.label || 'SLA Pausado'} (${pct}%)`;
        slaBar.style.background = 'var(--color-paused)';
      } else {
        pauseNotice.style.display = 'none';
        slaText.innerText = evalData.label || 'Dentro del SLA';
        if (evalData.semaforo === 'red') slaBar.style.background = 'var(--color-danger)';
        else if (evalData.semaforo === 'orange') slaBar.style.background = 'var(--color-warning)';
        else slaBar.style.background = 'var(--color-success)';
      }

      // Control dinámico de acciones según Rol y Estado
      const role = window.currentRoleType || 'admin';
      const actionsPanel = document.getElementById('dt-actions-panel');
      const btnAssign = document.getElementById('btn-action-assign');
      const btnPauseUser = document.getElementById('btn-action-pause-user');
      const btnPauseMat = document.getElementById('btn-action-pause-material');
      const btnResume = document.getElementById('btn-action-resume');
      const btnEscalate = document.getElementById('btn-action-escalate');
      const btnResolve = document.getElementById('btn-action-resolve');
      const btnClose = document.getElementById('btn-action-close');

      [btnAssign, btnPauseUser, btnPauseMat, btnResume, btnEscalate, btnResolve, btnClose].forEach((b) => {
        if (b) b.style.display = 'none';
      });
      if (actionsPanel) actionsPanel.style.display = '';

      if (t.estado === 'Cerrado' || t.estado === 'Cancelado') {
        if (actionsPanel) actionsPanel.style.display = 'none';
      } else if (role === 'usuario') {
        if (t.estado === 'Resuelto') {
          if (btnClose) btnClose.style.display = 'inline-flex';
        } else {
          if (actionsPanel) actionsPanel.style.display = 'none';
        }
      } else if (role === 'proveedor_n3') {
        if (t.estado !== 'Resuelto' && btnResolve) btnResolve.style.display = 'inline-flex';
        else if (actionsPanel) actionsPanel.style.display = 'none';
      } else {
        // admin, agente_n1, especialista_n2
        if (t.estado !== 'Resuelto') {
          if ((role === 'admin' || role === 'agente_n1') && btnAssign) btnAssign.style.display = 'inline-flex';
          if (t.sla_pausado) {
            if (btnResume) btnResume.style.display = 'inline-flex';
          } else {
            if (btnPauseUser) btnPauseUser.style.display = 'inline-flex';
            if (btnPauseMat) btnPauseMat.style.display = 'inline-flex';
          }
          if (btnEscalate) btnEscalate.style.display = 'inline-flex';
          if (btnResolve) btnResolve.style.display = 'inline-flex';
        }
        if ((t.estado === 'Resuelto' || role === 'admin') && btnClose) {
          btnClose.style.display = 'inline-flex';
        }
      }

      // Bitácora Inmutable
      const timeline = document.getElementById('dt-timeline');
      timeline.innerHTML = '';
      const historyList = t.historial || [];

      historyList.forEach((h) => {
        const item = document.createElement('div');
        item.className = 'timeline-item';
        item.innerHTML = `
          <div class="timeline-dot"></div>
          <div class="timeline-content">
            <div class="timeline-header">
              <span class="timeline-user"><strong>${escapeHtml(h.usuario_nombre || 'Sistema')}</strong> (${escapeHtml(h.usuario_rol_nombre || h.usuario_rol || 'TI')}) · ${escapeHtml(h.accion)}</span>
              <span class="timeline-time">${escapeHtml(h.created_at)}</span>
            </div>
            <div class="timeline-body">${escapeHtml(h.comentario || '')}</div>
            ${h.estado_nuevo ? `<div style="margin-top:4px; font-size:11px; color:var(--text-muted);">Estado resultante: <strong style="color:var(--text-primary);">${escapeHtml(h.estado_nuevo)}</strong></div>` : ''}
          </div>
        `;
        timeline.appendChild(item);
      });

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
