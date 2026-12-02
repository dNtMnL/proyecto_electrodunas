/**
 * @file api-client.js
 * @description Cliente HTTP centralizado para ElectroDesk ITSM.
 *              Gestiona cabeceras de autenticación, serialización de parámetros,
 *              manejo de tokens HMAC-SHA256 y normalización de errores.
 * @module client/api-client
 */

(function (window) {
  'use strict';

  class ApiClient {
    constructor() {
      this.baseUrl = '';
      this.tokenKey = 'electrodesk_auth_token';
      this.activeUserId = 1;
    }

    /**
     * Obtiene el token de sesión almacenado en localStorage.
     * @returns {string|null}
     */
    getToken() {
      try {
        return localStorage.getItem(this.tokenKey);
      } catch {
        return null;
      }
    }

    /**
     * Guarda el token de sesión.
     * @param {string} token
     */
    setToken(token) {
      try {
        localStorage.setItem(this.tokenKey, token);
      } catch {
        // Fallback silencioso
      }
    }

    /**
     * Elimina el token de sesión (logout).
     */
    clearToken() {
      try {
        localStorage.removeItem(this.tokenKey);
      } catch {}
    }

    /**
     * Construye las cabeceras estándar para todas las peticiones.
     * @returns {Record<string, string>}
     */
    getHeaders() {
      const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'x-user-id': String(this.activeUserId || 1),
      };

      const token = this.getToken();
      if (token) {
        headers['x-auth-token'] = token;
        headers['Authorization'] = `Bearer ${token}`;
      }

      return headers;
    }

    /**
     * Procesa la respuesta HTTP y extrae el payload JSON.
     * @param {Response} res
     * @returns {Promise<any>}
     */
    async handleResponse(res) {
      let data = null;
      const contentType = res.headers.get('content-type') || '';

      if (contentType.includes('application/json')) {
        try {
          data = await res.json();
        } catch {
          data = { success: false, error: 'Error al interpretar respuesta del servidor.' };
        }
      } else {
        data = { success: res.ok, message: await res.text() };
      }

      if (!res.ok) {
        const errorMsg = data.error || data.message || `Error del servidor HTTP ${res.status}`;
        const err = new Error(errorMsg);
        err.status = res.status;
        err.details = data.details || null;
        throw err;
      }

      return data;
    }

    /**
     * Petición GET con query parameters opcionales.
     * @param {string} endpoint
     * @param {Record<string, any>} [params]
     * @returns {Promise<any>}
     */
    async get(endpoint, params = {}) {
      const query = new URLSearchParams();
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null && v !== '') {
          query.append(k, String(v));
        }
      }
      const qs = query.toString();
      const url = qs ? `${endpoint}?${qs}` : endpoint;

      const res = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
      });
      return this.handleResponse(res);
    }

    /**
     * Petición POST con payload JSON.
     * @param {string} endpoint
     * @param {any} [body={}]
     * @returns {Promise<any>}
     */
    async post(endpoint, body = {}) {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(body),
      });
      return this.handleResponse(res);
    }

    /**
     * Petición PATCH con payload JSON.
     * @param {string} endpoint
     * @param {any} [body={}]
     * @returns {Promise<any>}
     */
    async patch(endpoint, body = {}) {
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: this.getHeaders(),
        body: JSON.stringify(body),
      });
      return this.handleResponse(res);
    }
  }

  // Exponer instancia singleton global en window.api
  window.api = new ApiClient();
})(window);
