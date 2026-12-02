/**
 * @file kb.view.js
 * @description Vista de Base de Conocimiento (KEDB), Panel Lateral de Procedimiento y Buscador N0.
 * @module client/views/kb.view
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

  function openKbDrawer(article) {
    const drawer = document.getElementById('kb-detail-drawer');
    if (!drawer || !article) return;

    const codeEl = document.getElementById('kb-drawer-code');
    const titleEl = document.getElementById('kb-drawer-title');
    const metaEl = document.getElementById('kb-drawer-meta');
    const bodyEl = document.getElementById('kb-drawer-body');

    if (codeEl) codeEl.innerText = article.codigo || 'KB';
    if (titleEl) titleEl.innerText = article.titulo || 'Procedimiento KEDB';
    if (metaEl) {
      metaEl.innerText = `${article.categoria_nombre || 'Procedimiento estándar'} · Autor: ${article.autor_nombre || 'Especialista TI'} · Aplicado ${article.veces_utilizado || 0} veces`;
    }

    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="kb-drawer-section">
          <div class="rca-section-label">Síntoma reportado</div>
          <p style="font-size:13px; color:var(--text-secondary); line-height:1.5;">${escapeHtml(article.sintomas || 'No especificado')}</p>
        </div>
        <div class="kb-drawer-section">
          <div class="rca-section-label">Causa raíz identificada</div>
          <p style="font-size:13px; color:var(--text-secondary); line-height:1.5;">${escapeHtml(article.causa_raiz || 'No especificada')}</p>
        </div>
        ${article.lista_materiales_requeridos ? `
          <div class="kb-drawer-section">
            <div class="rca-section-label">Checklist / Recursos previos al despacho</div>
            <div style="background:var(--sla-warn-bg); border:1px solid var(--sla-warn-border); border-radius:4px; padding:10px 12px; font-size:12.5px; color:var(--text-primary); line-height:1.5;">
              ${escapeHtml(article.lista_materiales_requeridos)}
            </div>
          </div>
        ` : ''}
        <div class="kb-drawer-section">
          <div class="rca-section-label">Solución paso a paso</div>
          <pre class="kb-drawer-pre">${escapeHtml(article.solucion_paso_a_paso || '')}</pre>
        </div>
      `;
    }

    drawer.classList.add('active');
  }

  async function loadKnowledgeBase() {
    const search = (document.getElementById('kb-search')?.value || '').trim();
    const params = search ? { search } : {};
    const container = document.getElementById('kb-container');

    if (container) {
      container.innerHTML = '<div class="state-loading" style="grid-column:1/-1;">Cargando artículos de conocimiento...</div>';
    }

    try {
      const res = await window.api.get('/api/kb', params);
      const articles = Array.isArray(res) ? res : (res.data || []);
      if (!container) return;
      container.innerHTML = '';

      if (articles.length === 0) {
        container.innerHTML = `
          <div class="state-empty" style="grid-column:1/-1;">
            <strong>Sin artículos coincidentes</strong>
            No se encontraron procedimientos en la Base de Conocimiento${search ? ` para "${escapeHtml(search)}"` : ''}.
          </div>
        `;
        return;
      }

      articles.forEach((a) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'kb-card';
        card.setAttribute('aria-label', `Ver procedimiento ${a.codigo}: ${a.titulo}`);

        card.innerHTML = `
          <div>
            <div class="kb-card-top">
              <span class="code-id">${escapeHtml(a.codigo)}</span>
              ${a.habilitado_bot_n0 ? '<span class="tag-neutral">Bot N0</span>' : ''}
            </div>
            <h4>${escapeHtml(a.titulo)}</h4>
            <p class="kb-card-symptom">${escapeHtml(a.sintomas || 'Sin descripción de síntoma')}</p>
          </div>
          <div class="kb-card-footer">
            <span class="kb-card-cat">${escapeHtml(a.categoria_nombre || 'Estándar')} · ${a.veces_utilizado || 0} usos</span>
            <span class="kb-card-link">Ver procedimiento →</span>
          </div>
        `;

        card.addEventListener('click', () => openKbDrawer(a));
        container.appendChild(card);
      });
    } catch (err) {
      console.error('Error cargando KB:', err);
      if (container) {
        container.innerHTML = `
          <div class="state-error" style="grid-column:1/-1;">
            <strong>Error al cargar</strong>
            No se pudo consultar la Base de Conocimiento.
          </div>
        `;
      }
      if (typeof window.showToast === 'function') {
        window.showToast('Error al cargar la Base de Conocimiento.', 'error');
      }
    }
  }

  async function askAssistant(queryText) {
    const output = document.getElementById('assistant-n0-output');
    if (!output) return;
    output.innerHTML = '<span style="color:var(--text-muted);">Consultando Base de Conocimiento N0...</span>';
    output.style.display = 'block';

    try {
      const res = await window.api.get('/api/kb/assistant', { q: queryText });
      const matches = res.matches || [];
      let html = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
          <div>
            <strong style="color:var(--text-primary);">Resultado Nivel 0:</strong>
            <span>${escapeHtml(res.answer || '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</span>
          </div>
          <button type="button" class="btn-text-action" id="btn-close-n0-reply" style="padding:2px 6px; min-height:28px;">Ocultar</button>
        </div>
      `;
      if (matches.length > 0) {
        const m = matches[0];
        html += `
          <div style="margin-top:10px; padding:12px; background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:4px; font-size:12.5px; min-width:0;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
              <span class="code-id">${escapeHtml(m.codigo)}</span>
              <strong style="color:var(--text-primary);">${escapeHtml(m.titulo)}</strong>
            </div>
            <pre style="white-space:pre-wrap; font-family:var(--font-sans); color:var(--text-secondary); line-height:1.5; margin:0;">${escapeHtml(m.solucion_paso_a_paso)}</pre>
            ${m.lista_materiales_requeridos ? `<div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border-subtle); color:var(--sla-warn);"><strong>Kit / Checklist:</strong> ${escapeHtml(m.lista_materiales_requeridos)}</div>` : ''}
          </div>
        `;
      }
      output.innerHTML = html;
      output.querySelector('#btn-close-n0-reply')?.addEventListener('click', () => {
        output.style.display = 'none';
      });
    } catch (err) {
      output.innerHTML = '<span style="color:var(--sla-breach);">No se pudo consultar al Asistente Virtual N0 en este momento.</span>';
      output.style.display = 'block';
    }
  }

  window.KbView = {
    load: loadKnowledgeBase,
    askAssistant,
  };
})(window);
