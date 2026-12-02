/**
 * @file http.helper.js
 * @description Enrutador HTTP ligero y de alto rendimiento nativo en Node.js (zero-dependency).
 *              Proporciona soporte para middleware en cadena, parámetros de ruta (:id),
 *              parseo automático de JSON, query strings y servicio de estáticos.
 * @module utils/http.helper
 */

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const url = require('node:url');
const { errorHandler, notFoundHandler } = require('../middlewares/error.middleware');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

class MiniRouter {
  constructor() {
    this.routes = [];
    this.middlewares = [];
  }

  use(...middlewares) {
    for (const mw of middlewares) {
      if (typeof mw === 'function') {
        this.middlewares.push(mw);
      }
    }
    return this;
  }

  addRoute(method, routePath, handlers) {
    // Convertir ruta con parámetros /api/tickets/:id a RegExp
    const paramNames = [];
    const regexPattern = routePath
      .replace(/:([a-zA-Z0-9_]+)/g, (_, paramName) => {
        paramNames.push(paramName);
        return '([^/]+)';
      })
      .replace(/\//g, '\\/');

    const regex = new RegExp(`^${regexPattern}$`);

    this.routes.push({
      method: method.toUpperCase(),
      path: routePath,
      regex,
      paramNames,
      handlers: handlers.flat(),
    });
    return this;
  }

  get(path, ...handlers) {
    return this.addRoute('GET', path, handlers);
  }

  post(path, ...handlers) {
    return this.addRoute('POST', path, handlers);
  }

  put(path, ...handlers) {
    return this.addRoute('PUT', path, handlers);
  }

  patch(path, ...handlers) {
    return this.addRoute('PATCH', path, handlers);
  }

  delete(path, ...handlers) {
    return this.addRoute('DELETE', path, handlers);
  }
}

/**
 * Parsea el cuerpo de la petición como JSON
 * @param {http.IncomingMessage} req
 * @returns {Promise<object>}
 */
function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      // Protección contra payloads mayores a 5MB
      if (body.length > 5 * 1024 * 1024) {
        reject(new Error('Payload demasiado grande (límite: 5MB)'));
      }
    });
    req.on('end', () => {
      if (!body.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error('Cuerpo de la petición no es un JSON válido'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Decora el objeto de respuesta HTTP con helpers convenientes (status, json, send)
 * @param {http.ServerResponse} res
 */
function decorateResponse(res) {
  res.statusCode = 200;

  res.status = function (code) {
    res.statusCode = code;
    return res;
  };

  res.json = function (data) {
    const payload = JSON.stringify(data);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Length', Buffer.byteLength(payload));
    res.end(payload);
  };

  res.send = function (data, contentType = 'text/plain; charset=utf-8') {
    res.setHeader('Content-Type', contentType);
    res.end(data);
  };
}

/**
 * Sirve un archivo estático desde el directorio public/
 * @param {string} pathname
 * @param {string} publicDir
 * @param {http.ServerResponse} res
 * @returns {boolean} true si el archivo fue servido
 */
function serveStaticFile(pathname, publicDir, res) {
  let relativePath = pathname === '/' ? 'index.html' : pathname;
  // Prevenir path traversal attacks
  const safePath = path.normalize(relativePath).replace(/^(\.\.[\/\\])+/, '');
  const filePath = path.join(publicDir, safePath);

  if (!fs.existsSync(filePath)) {
    return false;
  }

  const stat = fs.statSync(filePath);
  if (!stat.isFile()) {
    return false;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Cache-Control': 'no-cache',
  });

  const stream = fs.createReadStream(filePath);
  stream.pipe(res);
  return true;
}

/**
 * Fábrica de la aplicación HTTP
 * @param {object} [options]
 * @param {string} [options.publicDir] - Directorio para estáticos (por defecto ../../public)
 * @returns {MiniRouter & { listen, handleRequest }}
 */
function createApp(options = {}) {
  const router = new MiniRouter();
  const publicDir = options.publicDir || path.resolve(__dirname, '../../public');

  async function handleRequest(req, res) {
    decorateResponse(res);

    // Cabeceras CORS estándar
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-auth-token, x-user-id');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const parsedUrl = new URL(req.url, 'http://localhost');
    const pathname = parsedUrl.pathname;
    const query = {};
    for (const [k, v] of parsedUrl.searchParams.entries()) {
      query[k] = v;
    }
    req.query = query;
    req.path = pathname;

    // 1. Si no es ruta de API, intentar servir archivo estático
    if (!pathname.startsWith('/api/')) {
      const served = serveStaticFile(pathname, publicDir, res);
      if (served) return;
    }

    // 2. Parsear JSON body para métodos que lo admitan
    if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
      try {
        req.body = await parseJsonBody(req);
      } catch (err) {
        return errorHandler(err, req, res);
      }
    } else {
      req.body = {};
    }

    // 3. Buscar ruta coincidente
    let matchedRoute = null;
    const reqMethod = req.method.toUpperCase();

    for (const r of router.routes) {
      if (r.method !== reqMethod) continue;
      const match = pathname.match(r.regex);
      if (match) {
        matchedRoute = r;
        req.params = {};
        r.paramNames.forEach((name, index) => {
          req.params[name] = match[index + 1];
        });
        break;
      }
    }

    if (!matchedRoute) {
      return notFoundHandler(req, res);
    }

    // 4. Ejecutar cadena de middlewares globales + handlers de ruta
    const pipeline = [...router.middlewares, ...matchedRoute.handlers];
    let index = 0;

    function next(err) {
      if (err) {
        return errorHandler(err, req, res);
      }
      if (index < pipeline.length) {
        const handler = pipeline[index++];
        try {
          const result = handler(req, res, next);
          // Si el handler es async y devuelve Promise
          if (result && typeof result.then === 'function') {
            result.catch(next);
          }
        } catch (syncErr) {
          next(syncErr);
        }
      }
    }

    next();
  }

  const server = http.createServer(handleRequest);

  router.listen = function (port, callback) {
    return server.listen(port, callback);
  };

  router.server = server;
  router.handleRequest = handleRequest;

  return router;
}

module.exports = {
  createApp,
  MiniRouter,
};
