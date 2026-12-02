/**
 * ====================================================================
 * ELECTRODESK ITSM v2.0 - ORQUESTADOR FRONTEND (CLEAN ARCHITECTURE)
 * Organización: Electro Dunas S.A.A.
 * ====================================================================
 */

let activeUserId = 1;
let currentTicketId = null;
let selectedCsatRating = 5;

const USERS_SIM = {
  1: { name: 'Ing. Carlos Mendoza Poma', role: 'Administrador TI / CAB', roleType: 'admin', initials: 'CM', sede: 'Sede Central Ica' },
  2: { name: 'Valeria Ríos Cárdenas', role: 'Service Desk / Soporte N1', roleType: 'agente_n1', initials: 'VR', sede: 'Sede Central Ica' },
  3: { name: 'Jorge Peña Salazar', role: 'Especialista N2 Redes', roleType: 'especialista_n2', initials: 'JP', sede: 'Sede Central Ica' },
  4: { name: 'Miguel Huamán Quispe', role: 'Especialista N2 Atención de Fallas', roleType: 'especialista_n2', initials: 'MH', sede: 'Sede Central Ica' },
  5: { name: 'Elena Soto Armas', role: 'Especialista N2 Seguridad TI', roleType: 'especialista_n2', initials: 'ES', sede: 'Sede Central Ica' },
  6: { name: 'Soporte Consultoría Comercial N3', role: 'Proveedor Externo N3', roleType: 'proveedor_n3', initials: 'N3', sede: 'Remoto / Lima' },
  7: { name: 'José Ramos (Cuadrilla TCT)', role: 'Usuario / Cuadrilla Campo', roleType: 'usuario', initials: 'JR', sede: 'Pisco' },
  8: { name: 'Raúl Alarcón (Cuadrilla TCT)', role: 'Usuario / Cuadrilla Campo', roleType: 'usuario', initials: 'RA', sede: 'Palpa' },
  9: { name: 'María Gómez (Caja Comercial)', role: 'Usuario / Área Comercial', roleType: 'usuario', initials: 'MG', sede: 'Chincha' },
  10: { name: 'Patricia Flores (Finanzas)', role: 'Usuario / Finanzas', roleType: 'usuario', initials: 'PF', sede: 'Sede Central Ica' },
};

window.currentRoleType = 'admin';
window.activeUserId = 1;

function showToast(message, type = 'success', title = '') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = {
    success: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    error: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
    warning: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    info: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  };
  const titles = { success: 'Operación completada', error: 'Error', warning: 'Atención', info: 'Información' };

  toast.innerHTML = `
    <div class="toast-icon" aria-hidden="true">${icons[type] || icons.success}</div>
    <div class="toast-content">
      <div class="toast-title">${title || titles[type]}</div>
      <div class="toast-message">${message}</div>
    </div>
    <button type="button" class="toast-close" aria-label="Cerrar">&times;</button>
  `;

  toast.querySelector('.toast-close').addEventListener('click', () => toast.remove());
  container.appendChild(toast);

  setTimeout(() => {
    if (toast.parentElement) {
      toast.classList.add('toast-fade-out');
      setTimeout(() => toast.remove(), 220);
    }
  }, 4200);
}
window.showToast = showToast;

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('active');
}

function initCsatWidget() {
  const container = document.getElementById('csat-star-container');
  const label = document.getElementById('csat-rating-label');
  if (!container || !label) return;
  const starTexts = {
    1: '1/5 · Muy insatisfecho',
    2: '2/5 · Insatisfecho',
    3: '3/5 · Regular / Aceptable',
    4: '4/5 · Satisfecho con la atención',
    5: '5/5 · Excelente servicio técnico',
  };
  const stars = container.querySelectorAll('.star');
  function renderStars(r) {
    stars.forEach((s) => s.classList.toggle('selected', parseInt(s.dataset.value, 10) <= r));
    label.textContent = starTexts[r] || `${r}/5`;
  }
  stars.forEach((s) => {
    s.addEventListener('click', () => {
      selectedCsatRating = parseInt(s.dataset.value, 10);
      renderStars(selectedCsatRating);
    });
  });
  renderStars(selectedCsatRating);
}

document.addEventListener('DOMContentLoaded', async () => {
  initNavigation();
  initRoleSwitcher();
  initFormCalculators();
  initChecklistRf08();
  initModals();
  initAssistantN0();
  initAdminTabs();
  await loadCategoriesAndCIs();
  await switchDemoSession(1, false);
});

// -------------------------------------------------------------
// AUTENTICACIÓN CON TOKEN HMAC REAL + DEMO SWITCH
// -------------------------------------------------------------
async function switchDemoSession(userId, notify = true) {
  try {
    const res = await window.api.post('/api/auth/demo-switch', { user_id: userId });
    if (res.token) window.api.setToken(res.token);
  } catch (err) {
    console.warn('Fallback sin token demo:', err.message);
  }
  applyRoleAdaptation(userId);
  const u = USERS_SIM[userId] || USERS_SIM[1];
  if (notify) showToast(`Sesión activa: ${u.name} (${u.role})`, 'info', 'Perfil RBAC');
}

function applyRoleAdaptation(userId) {
  const u = USERS_SIM[userId] || USERS_SIM[1];
  activeUserId = userId;
  window.activeUserId = userId;
  window.currentRoleType = u.roleType;
  if (window.api) window.api.activeUserId = userId;

  const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.innerText = v; };
  setTxt('header-user-name', u.name);
  setTxt('header-user-role', `${u.role} · ${u.sede}`);
  setTxt('avatar-initials', u.initials);

  document.querySelectorAll('.sidebar .nav-item[data-roles]').forEach((item) => {
    const allowed = (item.getAttribute('data-roles') || '').split(',');
    item.style.display = allowed.includes(u.roleType) ? '' : 'none';
  });

  let defaultView = 'view-dashboard';
  if (u.roleType === 'usuario') {
    setTxt('nav-text-tickets', 'Mis Tickets y Reportes');
    setTxt('nav-text-kb', 'Bot N0 y Guías');
    setTxt('btn-create-text', 'Reportar Incidente / Material');
    setTxt('tickets-view-title', 'Mis Incidentes y Solicitudes');
    setTxt('tickets-subtitle', `Seguimiento en vivo para ${u.name} (${u.sede})`);
    defaultView = 'view-tickets';
  } else if (u.roleType === 'agente_n1') {
    setTxt('nav-text-tickets', 'Mesa de Tickets (N1)');
    setTxt('nav-text-kb', 'Conocimiento (FCR / N0)');
    setTxt('btn-create-text', 'Nuevo Ticket');
    setTxt('tickets-view-title', 'Mesa de Ayuda TI — Cola N1 (SPOC)');
    setTxt('tickets-subtitle', 'Registro, priorización automática, checklist AT/BT y resolución FCR');
    defaultView = 'view-tickets';
  } else if (u.roleType === 'especialista_n2') {
    setTxt('nav-text-tickets', 'Casos Escalados (N2)');
    setTxt('btn-create-text', 'Registrar Incidente');
    setTxt('tickets-view-title', 'Bandeja de Especialistas N2');
    setTxt('tickets-subtitle', 'Incidentes escalados de Redes, Atención de Fallas y Seguridad');
    defaultView = 'view-tickets';
  } else if (u.roleType === 'proveedor_n3') {
    setTxt('nav-text-tickets', 'Casos Proveedor (N3)');
    setTxt('btn-create-text', 'Nuevo Ticket');
    setTxt('tickets-view-title', 'Casos Escalados a Proveedor N3');
    setTxt('tickets-subtitle', 'Seguimiento contractual de tercer nivel');
    defaultView = 'view-tickets';
  } else {
    setTxt('nav-text-tickets', 'Mesa Global de Tickets');
    setTxt('nav-text-kb', 'Conocimiento y Bot N0');
    setTxt('btn-create-text', 'Nuevo Ticket');
    setTxt('tickets-view-title', 'Mesa Global de Incidentes y Solicitudes (SPOC)');
    setTxt('tickets-subtitle', 'Supervisión integral del ciclo de vida ITIL 4 y semáforo SLA');
    defaultView = 'view-dashboard';
  }

  // Ocultar botón de publicación KB para perfil usuario (solo lectura KEDB)
  const btnNewKb = document.getElementById('btn-new-kb');
  if (btnNewKb) btnNewKb.style.display = u.roleType === 'usuario' ? 'none' : '';

  activateView(defaultView);
}

function activateView(targetView) {
  const links = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('.view-section');
  links.forEach((l) => {
    const active = l.getAttribute('data-view') === targetView;
    l.classList.toggle('active', active);
    l.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  sections.forEach((s) => (s.style.display = s.id === targetView ? 'block' : 'none'));

  // Cerrar drawer móvil al cambiar de vista
  const sidebar = document.getElementById('app-sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  const menuBtn = document.getElementById('btn-mobile-menu');
  if (sidebar) sidebar.classList.remove('is-open');
  if (sidebarBackdrop) sidebarBackdrop.classList.remove('active');
  if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');

  const ticketRoleTitle = document.getElementById('tickets-view-title')?.innerText || 'Mesa de Tickets (SPOC)';
  const ticketRoleSub = document.getElementById('tickets-subtitle')?.innerText || 'Registro centralizado, priorización y control de SLA';

  const viewMeta = {
    'view-dashboard': {
      title: 'Tablero Ejecutivo',
      subtitle: 'Indicadores de nivel de servicio ITIL 4, semáforo SLA y demanda por sede',
    },
    'view-tickets': {
      title: ticketRoleTitle,
      subtitle: ticketRoleSub,
    },
    'view-problems': {
      title: 'Gestión de Problemas (RCA)',
      subtitle: 'Investigación de incidentes recurrentes con 5 Porqués, Ishikawa 6M y errores conocidos',
    },
    'view-kb': {
      title: 'Base de Conocimiento y Asistente N0',
      subtitle: 'Procedimientos validados KEDB, listas de materiales AT/BT y autoservicio',
    },
    'view-cmdb': {
      title: 'Activos y CMDB',
      subtitle: 'Inventario de elementos de configuración integrado con código de barras',
    },
    'view-rfc': {
      title: 'Gestión de Cambios (RFC / CAB)',
      subtitle: 'Control de cambios en ventana nocturna, evaluación CAB y plan de reversión',
    },
    'view-admin': {
      title: 'Administración TI',
      subtitle: 'Cuentas y accesos RBAC, políticas SLA con buffer remoto y catálogo de categorías',
    },
  };

  const h1 = document.getElementById('page-title');
  const sub = document.getElementById('page-subtitle');
  const meta = viewMeta[targetView];
  if (meta) {
    if (h1) h1.innerText = meta.title;
    if (sub) sub.innerText = meta.subtitle;
  }

  // Mostrar "Nuevo Ticket" solo donde tiene sentido (Tablero y Mesa de Tickets)
  const createBtn = document.getElementById('btn-open-create-ticket');
  if (createBtn) {
    const showCreate = targetView === 'view-dashboard' || targetView === 'view-tickets';
    createBtn.style.display = showCreate ? '' : 'none';
  }

  if (targetView === 'view-dashboard') window.DashboardView?.load();
  else if (targetView === 'view-tickets') window.TicketsView?.load();
  else if (targetView === 'view-problems') window.ProblemsView?.load();
  else if (targetView === 'view-kb') window.KbView?.load();
  else if (targetView === 'view-cmdb') window.CmdbView?.load();
  else if (targetView === 'view-rfc') window.RfcView?.load();
  else if (targetView === 'view-admin') window.AdminView?.load();
}

function initNavigation() {
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      activateView(link.getAttribute('data-view'));
    });
  });

  // Drawer de barra lateral en pantallas <= 1024px
  const sidebar = document.getElementById('app-sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  const openBtn = document.getElementById('btn-mobile-menu');
  const closeBtn = document.getElementById('btn-sidebar-close');
  const setDrawer = (open) => {
    if (sidebar) sidebar.classList.toggle('is-open', open);
    if (backdrop) backdrop.classList.toggle('active', open);
    if (openBtn) openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  openBtn?.addEventListener('click', () => setDrawer(true));
  closeBtn?.addEventListener('click', () => setDrawer(false));
  backdrop?.addEventListener('click', () => setDrawer(false));

  // Panel lateral KEDB
  const kbDrawer = document.getElementById('kb-detail-drawer');
  const closeKbDrawer = () => kbDrawer?.classList.remove('active');
  document.getElementById('kb-drawer-close')?.addEventListener('click', closeKbDrawer);
  document.getElementById('kb-drawer-close-btn')?.addEventListener('click', closeKbDrawer);
  kbDrawer?.addEventListener('click', (e) => {
    if (e.target === kbDrawer) closeKbDrawer();
  });

  document.getElementById('filter-search')?.addEventListener('input', debounce(() => window.TicketsView?.load(), 250));
  document.getElementById('filter-tipo')?.addEventListener('change', () => window.TicketsView?.load());
  document.getElementById('filter-prioridad')?.addEventListener('change', () => window.TicketsView?.load());
  document.getElementById('filter-estado')?.addEventListener('change', () => window.TicketsView?.load());
  document.getElementById('btn-refresh-tickets')?.addEventListener('click', () => window.TicketsView?.load());
  document.getElementById('kb-search')?.addEventListener('input', debounce(() => window.KbView?.load(), 250));
  document.getElementById('cmdb-search')?.addEventListener('input', debounce(() => window.CmdbView?.load(), 250));
  document.getElementById('cmdb-filter-tipo')?.addEventListener('change', () => window.CmdbView?.load());
}

function initRoleSwitcher() {
  const select = document.getElementById('select-active-role');
  if (!select) return;
  select.addEventListener('change', (e) => {
    switchDemoSession(parseInt(e.target.value, 10), true);
  });
}

function initAdminTabs() {
  document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.getAttribute('data-admin-tab');
      document.querySelectorAll('.admin-panel').forEach((p) => {
        p.style.display = p.id === target ? 'block' : 'none';
      });
    });
  });
}

function initAssistantN0() {
  const input = document.getElementById('assistant-n0-input');
  const btn = document.getElementById('btn-ask-assistant');
  if (btn && input) {
    btn.addEventListener('click', () => window.KbView?.askAssistant(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        window.KbView?.askAssistant(input.value);
      }
    });
  }
  document.querySelectorAll('.assistant-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const q = chip.getAttribute('data-q');
      if (input) input.value = q;
      window.KbView?.askAssistant(q);
    });
  });
}

// -------------------------------------------------------------
// CHECKLIST OBLIGATORIO AT/BT (RF08) EN MODAL DE CREACIÓN
// -------------------------------------------------------------
function initChecklistRf08() {
  const catSelect = document.getElementById('new-categoria');
  const wrapper = document.getElementById('checklist-rf08-wrapper');
  const counter = document.getElementById('rf08-counter');

  function updateChecklistVisibility() {
    if (!catSelect || !wrapper) return;
    const isRedElectrica = parseInt(catSelect.value, 10) === 1;
    wrapper.style.display = isRedElectrica ? 'block' : 'none';
  }

  function updateChecklistCount() {
    const checked = document.querySelectorAll('.rf08-check:checked').length;
    if (counter) {
      counter.innerText = `${checked} / 6`;
      counter.className = checked === 6 ? 'badge badge-p4' : 'badge badge-p2';
    }
  }

  catSelect?.addEventListener('change', updateChecklistVisibility);
  document.querySelectorAll('.rf08-check').forEach((chk) => {
    chk.addEventListener('change', updateChecklistCount);
  });

  window._updateChecklistVisibility = updateChecklistVisibility;
  window._updateChecklistCount = updateChecklistCount;
}

function initFormCalculators() {
  const impacto = document.getElementById('new-impacto');
  const urgencia = document.getElementById('new-urgencia');
  const sede = document.getElementById('new-sede');
  const preview = document.getElementById('preview-prioridad-box');

  function updatePreview() {
    const imp = impacto.value;
    const urg = urgencia.value;
    let prio = 'P4 - Baja';
    let tiempo = '24 horas hábiles';

    if ((imp === 'Alto' && urg === 'Alta') || (imp === 'Alto' && urg === 'Media') || (imp === 'Medio' && urg === 'Alta')) {
      prio = 'P1 - Crítica';
      tiempo = '4 horas (Resp. ≤ 30 min)';
    } else if ((imp === 'Alto' && urg === 'Baja') || (imp === 'Medio' && urg === 'Media') || (imp === 'Bajo' && urg === 'Alta')) {
      prio = 'P2 - Alta';
      tiempo = '16 horas hábiles (2 días háb.)';
    } else if ((imp === 'Medio' && urg === 'Baja') || (imp === 'Bajo' && urg === 'Media')) {
      prio = 'P3 - Media';
      tiempo = '16 horas hábiles (2 días háb.)';
    }

    const isRemote = ['Nazca', 'Palpa', 'Huancavelica', 'Ayacucho'].includes(sede.value);
    const extra = isRemote ? ' <span style="color:var(--sla-warn); font-weight:600;">(+24 h buffer zona alejada)</span>' : '';
    preview.innerHTML = `Prioridad estimada: <strong>${prio}</strong> · SLA resolución objetivo: <strong>${tiempo}</strong>${extra}`;
  }

  impacto?.addEventListener('change', updatePreview);
  urgencia?.addEventListener('change', updatePreview);
  sede?.addEventListener('change', updatePreview);
  updatePreview();
}

// -------------------------------------------------------------
// MODALES Y ACCIONES CRUD
// -------------------------------------------------------------
function initModals() {
  initCsatWidget();

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
  });

  document.getElementById('btn-open-create-ticket')?.addEventListener('click', () => {
    if (window._updateChecklistVisibility) window._updateChecklistVisibility();
    openModal('modal-create-ticket');
  });
  document.getElementById('modal-close-create')?.addEventListener('click', () => closeModal('modal-create-ticket'));
  document.getElementById('btn-cancel-create')?.addEventListener('click', () => closeModal('modal-create-ticket'));
  document.getElementById('modal-close-detail')?.addEventListener('click', () => closeModal('modal-detail-ticket'));
  document.getElementById('btn-close-detail')?.addEventListener('click', () => closeModal('modal-detail-ticket'));
  document.getElementById('btn-close-modal-status')?.addEventListener('click', () => closeModal('modal-status'));
  document.getElementById('btn-cancel-status')?.addEventListener('click', () => closeModal('modal-status'));
  document.getElementById('btn-close-modal-escalate')?.addEventListener('click', () => closeModal('modal-escalate'));
  document.getElementById('btn-cancel-escalate')?.addEventListener('click', () => closeModal('modal-escalate'));
  document.getElementById('btn-close-modal-resolve')?.addEventListener('click', () => closeModal('modal-resolve'));
  document.getElementById('btn-cancel-resolve')?.addEventListener('click', () => closeModal('modal-resolve'));
  document.getElementById('btn-close-modal-close')?.addEventListener('click', () => closeModal('modal-close'));
  document.getElementById('btn-cancel-close')?.addEventListener('click', () => closeModal('modal-close'));

  document.getElementById('btn-open-login')?.addEventListener('click', () => openModal('modal-login'));
  document.getElementById('btn-new-kb')?.addEventListener('click', () => openModal('modal-new-kb'));
  document.getElementById('btn-new-problem')?.addEventListener('click', () => openModal('modal-new-problem'));
  document.getElementById('btn-new-ci')?.addEventListener('click', () => openModal('modal-new-ci'));
  document.getElementById('btn-new-rfc')?.addEventListener('click', () => openModal('modal-new-rfc'));
  document.getElementById('btn-open-new-user')?.addEventListener('click', () => openModal('modal-new-user'));
  document.getElementById('btn-open-new-cat')?.addEventListener('click', () => openModal('modal-new-cat'));

  // 1. Login Real PBKDF2 + HMAC-SHA256
  document.getElementById('form-login')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const resp = await window.api.post('/api/auth/login', {
        username: document.getElementById('login-username').value.trim(),
        password: document.getElementById('login-password').value,
      });
      window.api.setToken(resp.token);
      closeModal('modal-login');
      const sel = document.getElementById('select-active-role');
      if (sel && resp.user?.id) sel.value = String(resp.user.id);
      applyRoleAdaptation(resp.user.id);
      showToast(`Bienvenido, ${resp.user.nombre_completo} (Token HMAC-SHA256 activo).`, 'success', 'Autenticación Exitosa');
    } catch (err) {
      showToast(err.message || 'Credenciales inválidas.', 'error', 'Error de Acceso');
    }
  });

  // 2. Crear Ticket (+ Validación RF08 Checklist AT/BT)
  document.getElementById('form-create-ticket')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const categoriaId = parseInt(document.getElementById('new-categoria').value, 10) || 1;
    let checklistPayload = null;

    if (categoriaId === 1) {
      const checkedItems = Array.from(document.querySelectorAll('.rf08-check:checked')).map((el) => el.value);
      if (checkedItems.length < 6) {
        showToast('RF08: Debe verificar los 6 ítems obligatorios del Checklist de Materiales AT/BT antes de registrar un ticket de Red Eléctrica.', 'warning', 'Despacho Bloqueado (RF08)');
        return;
      }
      checklistPayload = {
        tipo_tension: document.getElementById('rf08-tension').value,
        items: checkedItems,
        kit_contingencia_ok: true,
        kb_sugerido: 'KB-RED-001',
      };
    }

    const payload = {
      tipo: document.getElementById('new-tipo').value,
      categoria_id: categoriaId,
      titulo: document.getElementById('new-titulo').value.trim(),
      descripcion: document.getElementById('new-descripcion').value.trim(),
      impacto: document.getElementById('new-impacto').value,
      urgencia: document.getElementById('new-urgencia').value,
      sede_incidente: document.getElementById('new-sede').value,
      ci_id: parseInt(document.getElementById('new-ci').value, 10) || null,
      solicitante_id: activeUserId,
      checklist_materiales: checklistPayload,
    };

    try {
      const data = await window.api.post('/api/tickets', payload);
      showToast(data.message || `Ticket ${data.data?.codigo} creado.`, 'success', 'Ticket Registrado');
      closeModal('modal-create-ticket');
      document.getElementById('form-create-ticket').reset();
      document.querySelectorAll('.rf08-check').forEach((c) => (c.checked = false));
      if (window._updateChecklistCount) window._updateChecklistCount();
      window.TicketsView?.load();
      window.DashboardView?.load();
    } catch (err) {
      showToast(err.message || 'No se pudo registrar el ticket.', 'error');
    }
  });

  // 3. Acciones de Detalle de Ticket
  document.getElementById('btn-action-assign')?.addEventListener('click', () => openModal('modal-assign'));
  document.getElementById('btn-action-pause-user')?.addEventListener('click', () => {
    document.getElementById('modal-status-select').value = 'En Espera de Usuario';
    document.getElementById('modal-status-comment').value = 'SLA pausado en espera de validación o datos adicionales del usuario.';
    openModal('modal-status');
  });
  document.getElementById('btn-action-pause-material')?.addEventListener('click', () => {
    document.getElementById('modal-status-select').value = 'En Espera de Materiales';
    document.getElementById('modal-status-comment').value = 'SLA pausado por despacho logístico de repuestos AT/BT hacia zona remota.';
    openModal('modal-status');
  });
  document.getElementById('btn-action-resume')?.addEventListener('click', () => {
    document.getElementById('modal-status-select').value = 'En Proceso';
    document.getElementById('modal-status-comment').value = 'Material recibido; se reanuda atención técnica y reloj SLA.';
    openModal('modal-status');
  });
  document.getElementById('btn-action-escalate')?.addEventListener('click', () => openModal('modal-escalate'));
  document.getElementById('btn-action-resolve')?.addEventListener('click', () => {
    document.getElementById('modal-resolve-solution').value = 'Incidencia resuelta siguiendo protocolo técnico oficial y validada operativamente.';
    openModal('modal-resolve');
  });
  document.getElementById('btn-action-close')?.addEventListener('click', () => openModal('modal-close'));

  document.getElementById('modal-escalate-level')?.addEventListener('change', (e) => {
    const isN3 = e.target.value.includes('Nivel 3');
    document.getElementById('group-escalate-specialist').style.display = isN3 ? 'none' : 'block';
    document.getElementById('group-escalate-provider').style.display = isN3 ? 'block' : 'none';
  });

  // Confirmar Asignación (RF04)
  document.getElementById('btn-confirm-assign')?.addEventListener('click', async () => {
    const tid = window.currentTicketId;
    if (!tid) return;
    try {
      const resp = await window.api.post(`/api/tickets/${tid}/assign`, {
        asignado_a_id: parseInt(document.getElementById('modal-assign-user').value, 10),
      });
      closeModal('modal-assign');
      showToast(resp.message, 'success');
      window.TicketsView?.openDetail(tid);
      window.TicketsView?.load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Confirmar Estado / Pausa SLA
  document.getElementById('btn-confirm-status')?.addEventListener('click', async () => {
    const tid = window.currentTicketId;
    if (!tid) return;
    try {
      const resp = await window.api.post(`/api/tickets/${tid}/status`, {
        estado: document.getElementById('modal-status-select').value,
        comentario: document.getElementById('modal-status-comment').value.trim(),
      });
      closeModal('modal-status');
      showToast(resp.message, 'success');
      window.TicketsView?.openDetail(tid);
      window.TicketsView?.load();
      window.DashboardView?.load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Confirmar Escalamiento
  document.getElementById('btn-confirm-escalate')?.addEventListener('click', async () => {
    const tid = window.currentTicketId;
    if (!tid) return;
    const nuevoNivel = document.getElementById('modal-escalate-level').value;
    const isN3 = nuevoNivel.includes('Nivel 3');
    try {
      const resp = await window.api.post(`/api/tickets/${tid}/escalate`, {
        nuevo_nivel: nuevoNivel,
        motivo: document.getElementById('modal-escalate-reason').value.trim(),
        especialista_id: !isN3 ? parseInt(document.getElementById('modal-escalate-specialist').value, 10) : null,
        proveedor_externo: isN3 ? document.getElementById('modal-escalate-provider').value.trim() : null,
      });
      closeModal('modal-escalate');
      showToast(resp.message, 'success');
      window.TicketsView?.openDetail(tid);
      window.TicketsView?.load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Confirmar Resolución
  document.getElementById('btn-confirm-resolve')?.addEventListener('click', async () => {
    const tid = window.currentTicketId;
    if (!tid) return;
    const kbVal = document.getElementById('modal-resolve-kb').value;
    try {
      const resp = await window.api.post(`/api/tickets/${tid}/resolve`, {
        solucion: document.getElementById('modal-resolve-solution').value.trim(),
        material_real_utilizado: document.getElementById('modal-resolve-material').value.trim() || null,
        kb_articulo_id: kbVal ? parseInt(kbVal, 10) : null,
      });
      closeModal('modal-resolve');
      showToast(resp.message, 'success');
      window.TicketsView?.openDetail(tid);
      window.TicketsView?.load();
      window.DashboardView?.load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Confirmar Cierre y CSAT
  document.getElementById('btn-confirm-close')?.addEventListener('click', async () => {
    const tid = window.currentTicketId;
    if (!tid) return;
    try {
      const resp = await window.api.post(`/api/tickets/${tid}/close`, {
        csat_puntuacion: selectedCsatRating,
        csat_comentario: document.getElementById('modal-close-feedback').value.trim(),
      });
      closeModal('modal-close');
      showToast(`${resp.message} (${selectedCsatRating}/5 CSAT)`, 'success');
      window.TicketsView?.openDetail(tid);
      window.TicketsView?.load();
      window.DashboardView?.load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // 4. Nuevo Artículo KB
  document.getElementById('form-new-kb')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const resp = await window.api.post('/api/kb', {
        titulo: document.getElementById('kb-new-titulo').value.trim(),
        sintomas: document.getElementById('kb-new-sintomas').value.trim(),
        causa_raiz: document.getElementById('kb-new-causa').value.trim(),
        lista_materiales_requeridos: document.getElementById('kb-new-materiales').value.trim(),
        solucion_paso_a_paso: document.getElementById('kb-new-solucion').value.trim(),
        categoria_id: 1,
      });
      closeModal('modal-new-kb');
      e.target.reset();
      showToast(resp.message, 'success');
      window.KbView?.load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // 5. Nuevo Problema RCA
  document.getElementById('form-new-problem')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const resp = await window.api.post('/api/problems', {
        titulo: document.getElementById('prb-titulo').value.trim(),
        descripcion: document.getElementById('prb-descripcion').value.trim(),
        cinco_porques: document.getElementById('prb-porques').value.trim(),
        causa_raiz_ishikawa: document.getElementById('prb-ishikawa').value.trim(),
        workaround_kedb: document.getElementById('prb-workaround').value.trim(),
        accion_definitiva: document.getElementById('prb-accion').value.trim(),
      });
      closeModal('modal-new-problem');
      e.target.reset();
      showToast(resp.message, 'success');
      window.ProblemsView?.load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // 6. Nuevo Activo CMDB
  document.getElementById('form-new-ci')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const resp = await window.api.post('/api/cmdb', {
        codigo_activo: document.getElementById('ci-new-codigo').value.trim(),
        codigo_barras: document.getElementById('ci-new-barras').value.trim(),
        nombre: document.getElementById('ci-new-nombre').value.trim(),
        tipo: document.getElementById('ci-new-tipo').value,
        criticidad: document.getElementById('ci-new-criticidad').value,
        ubicacion: document.getElementById('ci-new-ubicacion').value.trim(),
        descripcion: document.getElementById('ci-new-desc').value.trim(),
      });
      closeModal('modal-new-ci');
      e.target.reset();
      showToast(resp.message, 'success');
      window.CmdbView?.load();
      loadCategoriesAndCIs();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // 7. Nueva Solicitud RFC
  document.getElementById('form-new-rfc')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const resp = await window.api.post('/api/rfc', {
        titulo: document.getElementById('rfc-new-titulo').value.trim(),
        descripcion: document.getElementById('rfc-new-desc').value.trim(),
        justificacion: document.getElementById('rfc-new-just').value.trim(),
        impacto: document.getElementById('rfc-new-impacto').value,
        riesgo: document.getElementById('rfc-new-riesgo').value,
        plan_implementacion: document.getElementById('rfc-new-impl').value.trim(),
        plan_reversion: document.getElementById('rfc-new-rev').value.trim(),
      });
      closeModal('modal-new-rfc');
      e.target.reset();
      showToast(resp.message, 'success');
      window.RfcView?.load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // 8. Admin TI: Nuevo Usuario y Nueva Categoría
  document.getElementById('form-new-user')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const resp = await window.api.post('/api/users', {
        username: document.getElementById('usr-username').value.trim(),
        rol: document.getElementById('usr-rol').value,
        nombre_completo: document.getElementById('usr-nombre').value.trim(),
        email: document.getElementById('usr-email').value.trim(),
        grupo_especialidad: document.getElementById('usr-grupo').value.trim(),
        sede: document.getElementById('usr-sede').value.trim(),
      });
      closeModal('modal-new-user');
      e.target.reset();
      showToast(resp.message, 'success');
      window.AdminView?.load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('form-new-cat')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const resp = await window.api.post('/api/categories', {
        codigo: document.getElementById('cat-codigo').value.trim(),
        nombre: document.getElementById('cat-nombre').value.trim(),
        tipo: document.getElementById('cat-tipo').value,
        descripcion: document.getElementById('cat-desc').value.trim(),
      });
      closeModal('modal-new-cat');
      e.target.reset();
      showToast(resp.message, 'success');
      window.AdminView?.load();
      loadCategoriesAndCIs();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) bd.classList.remove('active');
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.active').forEach((m) => m.classList.remove('active'));
      document.getElementById('kb-detail-drawer')?.classList.remove('active');
      document.getElementById('app-sidebar')?.classList.remove('is-open');
      document.getElementById('sidebar-backdrop')?.classList.remove('active');
      document.getElementById('btn-mobile-menu')?.setAttribute('aria-expanded', 'false');
    }
  });
}

async function loadCategoriesAndCIs() {
  try {
    const [catData, ciData] = await Promise.all([
      window.api.get('/api/categories'),
      window.api.get('/api/cmdb'),
    ]);
    const categories = catData.data || [];
    const cis = ciData.data || [];

    const catSelect = document.getElementById('new-categoria');
    if (catSelect) {
      catSelect.innerHTML = '';
      categories.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.innerText = `${c.nombre} (${c.tipo})`;
        catSelect.appendChild(opt);
      });
      if (window._updateChecklistVisibility) window._updateChecklistVisibility();
    }

    const ciSelect = document.getElementById('new-ci');
    if (ciSelect) {
      ciSelect.innerHTML = '<option value="">-- Sin activo específico --</option>';
      cis.forEach((ci) => {
        const opt = document.createElement('option');
        opt.value = ci.id;
        opt.innerText = `${ci.codigo_activo} [${ci.codigo_barras || 'S/C'}] - ${ci.nombre}`;
        ciSelect.appendChild(opt);
      });
    }
  } catch (err) {
    console.error('Error cargando catálogos:', err);
  }
}

function debounce(fn, wait) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}
