/**
 * @file kb.view.js
 * @description Vista de Base de Conocimiento (KEDB), Checklists y Asistente Virtual N0.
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

  async function loadKnowledgeBase() {
    const search = (document.getElementById('kb-search')?.value || '').trim();
    const params = search ? { search } : {};

    try {
      const res = await window.api.get('/api/kb', params);
      const articles = Array.isArray(res) ? res : (res.data || []);
      const container = document.getElementById('kb-container');
      if (!container) return;
      container.innerHTML = '';

      if (articles.length === 0) {
        container.innerHTML = `
          <div style="color:var(--text-muted); padding:32px; text-align:center; grid-column:1/-1;">
            No se encontraron artículos en la Base de Conocimiento para "${escapeHtml(search)}".
          </div>
        `;
        return;
      }

      articles.forEach((a) => {
        const card = document.createElement('div');
        card.className = 'kb-card';
        card.innerHTML = `
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <span style="font-size:11px; font-weight:700; color:var(--color-brand-accent-600);">
                ${escapeHtml(a.codigo)} · ${escapeHtml(a.categoria_nombre || 'Procedimiento Estándar')}
              </span>
              ${a.habilitado_bot_n0 ? '<span class="badge badge-p4" style="font-size:10px;">Bot N0</span>' : ''}
            </div>
            <h4 style="font-size:15px; font-weight:700; color:var(--color-brand-primary-700); margin-bottom:8px;">
              ${escapeHtml(a.titulo)}
            </h4>
            <p style="font-size:12.5px; margin-bottom:4px;"><strong>Síntoma:</strong> ${escapeHtml(a.sintomas || 'No especificado')}</p>
            <p style="font-size:12.5px; margin-bottom:8px;"><strong>Causa Raíz:</strong> ${escapeHtml(a.causa_raiz || 'No especificada')}</p>

            ${a.lista_materiales_requeridos ? `
              <div style="background:var(--color-brand-primary-50); border-left:3px solid var(--color-brand-primary-700); padding:9px 12px; border-radius:4px; margin:8px 0; font-size:12px;">
                <strong style="color:var(--color-brand-primary-700);">Checklist / Recursos Previos al Despacho:</strong><br>
                <span style="color:var(--text-secondary);">${escapeHtml(a.lista_materiales_requeridos)}</span>
              </div>
            ` : ''}

            <div style="background:var(--bg-surface-alt); border:1px solid var(--border-subtle); padding:10px 12px; border-radius:6px; font-size:12px; margin:8px 0;">
              <strong>Solución Paso a Paso:</strong>
              <pre style="white-space:pre-wrap; font-family:inherit; margin-top:5px; color:var(--text-secondary); line-height:1.45;">${escapeHtml(a.solucion_paso_a_paso || '')}</pre>
            </div>
          </div>
          <div style="font-size:11px; color:var(--text-muted); display:flex; justify-content:space-between; border-top:1px solid var(--border-subtle); padding-top:8px; margin-top:6px;">
            <span>Autor: <strong>${escapeHtml(a.autor_nombre || 'Especialista TI')}</strong></span>
            <span>Aplicado: <strong style="color:var(--color-brand-primary-700);">${a.veces_utilizado || 0} veces</strong> · Visitas: ${a.visitas || 0}</span>
          </div>
        `;
        container.appendChild(card);
      });
    } catch (err) {
      console.error('Error cargando KB:', err);
      if (typeof window.showToast === 'function') {
        window.showToast('Error al cargar la Base de Conocimiento.', 'error');
      }
    }
  }

  async function askAssistant(queryText) {
    const output = document.getElementById('assistant-n0-output');
    if (!output) return;
    try {
      const res = await window.api.get('/api/kb/assistant', { q: queryText });
      const matches = res.matches || [];
      let html = `<div><strong>🤖 Respuesta N0:</strong> ${escapeHtml(res.answer || '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</div>`;
      if (matches.length > 0) {
        const m = matches[0];
        html += `
          <div style="margin-top:8px; padding:10px; background:#F1F5F9; border-radius:6px; font-size:12px;">
            <strong style="color:#0A3B74;">${escapeHtml(m.codigo)} · ${escapeHtml(m.titulo)}</strong>
            <pre style="white-space:pre-wrap; font-family:inherit; margin-top:4px; color:#334155;">${escapeHtml(m.solucion_paso_a_paso)}</pre>
            ${m.lista_materiales_requeridos ? `<div style="margin-top:6px; color:#92400E;"><strong>Kit / Checklist:</strong> ${escapeHtml(m.lista_materiales_requeridos)}</div>` : ''}
          </div>
        `;
      }
      output.innerHTML = html;
      output.style.display = 'block';
    } catch (err) {
      output.innerHTML = 'No se pudo consultar al Asistente Virtual N0 en este momento.';
      output.style.display = 'block';
    }
  }

  window.KbView = {
    load: loadKnowledgeBase,
    askAssistant,
  };
})(window);
