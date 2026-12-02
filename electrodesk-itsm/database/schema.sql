-- ====================================================================
-- SISTEMA DE GESTIÓN DE SERVICIOS TI - ELECTRO DUNAS S.A.A.
-- Base de Datos Relacional: ElectroDesk ITSM v2.0 (Entrega Final)
-- Soporte integral ITIL 4:
--   1. Roles y Usuarios (RBAC)
--   2. Catálogo de Categorías de Servicio
--   3. CMDB integrada con Etiquetas de Código de Barras
--   4. Políticas de SLA (P1-P4 + Buffer Zona Alejada +24h)
--   5. Base de Conocimiento (KEDB) y Asistente Virtual N0
--   6. Service Desk (Incidentes y Solicitudes)
--   7. Checklist Obligatorio de Materiales AT/BT (RF08)
--   8. Gestión de Problemas y Causa Raíz - 5 Porqués e Ishikawa (RF11)
--   9. Bitácora Inmutable de Auditoría y Escalamiento
--  10. Gestión de Cambios - RFC y Comité CAB (RF12)
-- ====================================================================

PRAGMA foreign_keys = ON;

-- 1. TABLA: roles
CREATE TABLE IF NOT EXISTS roles (
    id TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    descripcion TEXT NOT NULL
);

-- 2. TABLA: usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    nombre_completo TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    telefono TEXT,
    rol TEXT NOT NULL REFERENCES roles(id),
    grupo_especialidad TEXT DEFAULT 'General',
    sede TEXT NOT NULL DEFAULT 'Sede Central Ica',
    activo INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. TABLA: categorias
CREATE TABLE IF NOT EXISTS categorias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('INCIDENTE', 'SOLICITUD', 'AMBOS')),
    descripcion TEXT
);

-- 4. TABLA: elementos_configuracion (CMDB con Código de Barras)
CREATE TABLE IF NOT EXISTS elementos_configuracion (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo_activo TEXT UNIQUE NOT NULL,
    codigo_barras TEXT UNIQUE,
    nombre TEXT NOT NULL,
    tipo TEXT NOT NULL,
    descripcion TEXT,
    ubicacion TEXT NOT NULL,
    responsable_id INTEGER REFERENCES usuarios(id),
    criticidad TEXT NOT NULL CHECK (criticidad IN ('Alta', 'Media', 'Baja')),
    estado TEXT NOT NULL DEFAULT 'Operativo'
);

-- 5. TABLA: configuracion_sla
CREATE TABLE IF NOT EXISTS configuracion_sla (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prioridad TEXT NOT NULL CHECK (prioridad IN ('P1', 'P2', 'P3', 'P4')),
    tipo_ticket TEXT NOT NULL CHECK (tipo_ticket IN ('INCIDENTE', 'SOLICITUD')),
    tiempo_respuesta_horas REAL NOT NULL,
    tiempo_resolucion_horas REAL NOT NULL,
    buffer_zona_alejada_horas REAL NOT NULL DEFAULT 24.0,
    descripcion TEXT
);

-- 6. TABLA: articulos_conocimiento (KEDB & Bot N0)
CREATE TABLE IF NOT EXISTS articulos_conocimiento (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT UNIQUE NOT NULL,
    titulo TEXT NOT NULL,
    categoria_id INTEGER REFERENCES categorias(id),
    ci_afectado_id INTEGER REFERENCES elementos_configuracion(id),
    sintomas TEXT NOT NULL,
    causa_raiz TEXT NOT NULL,
    solucion_paso_a_paso TEXT NOT NULL,
    lista_materiales_requeridos TEXT,
    habilitado_bot_n0 INTEGER NOT NULL DEFAULT 1,
    autor_id INTEGER REFERENCES usuarios(id),
    visitas INTEGER NOT NULL DEFAULT 0,
    veces_utilizado INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 7. TABLA: tickets (Incidentes y Solicitudes - Núcleo SPOC)
CREATE TABLE IF NOT EXISTS tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT UNIQUE NOT NULL,
    titulo TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('INCIDENTE', 'SOLICITUD')),
    categoria_id INTEGER REFERENCES categorias(id),
    ci_id INTEGER REFERENCES elementos_configuracion(id),
    solicitante_id INTEGER NOT NULL REFERENCES usuarios(id),
    asignado_a_id INTEGER REFERENCES usuarios(id),

    -- Evaluación Impacto / Urgencia / Prioridad ITIL 4
    impacto TEXT NOT NULL CHECK (impacto IN ('Alto', 'Medio', 'Bajo')),
    urgencia TEXT NOT NULL CHECK (urgencia IN ('Alta', 'Media', 'Baja')),
    prioridad TEXT NOT NULL CHECK (prioridad IN ('P1', 'P2', 'P3', 'P4')),

    -- Estado del Ciclo de Vida ITIL
    estado TEXT NOT NULL DEFAULT 'Nuevo',
    es_zona_alejada INTEGER NOT NULL DEFAULT 0,
    sede_incidente TEXT NOT NULL,

    -- Escalamiento (N0, N1, N2, N3)
    nivel_escalamiento TEXT NOT NULL DEFAULT 'N1',
    proveedor_escalado TEXT,
    motivo_escalamiento TEXT,

    -- Control Temporal y SLA
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    fecha_limite_respuesta DATETIME,
    fecha_limite_resolucion DATETIME,
    fecha_primera_respuesta DATETIME,
    fecha_resolucion DATETIME,
    fecha_cierre DATETIME,

    -- Manejo de Pausa de SLA
    sla_pausado INTEGER NOT NULL DEFAULT 0,
    fecha_inicio_pausa DATETIME,
    segundos_pausados INTEGER NOT NULL DEFAULT 0,

    -- Métricas de Calidad y Cierre
    resolucion_primer_contacto INTEGER NOT NULL DEFAULT 0,
    es_recurrente INTEGER NOT NULL DEFAULT 0,
    puntuacion_satisfaccion INTEGER,
    comentario_satisfaccion TEXT,
    solucion_aplicada TEXT,
    material_real_utilizado TEXT,
    hubo_falta_material INTEGER NOT NULL DEFAULT 0,
    kb_articulo_id INTEGER REFERENCES articulos_conocimiento(id)
);

-- 8. TABLA: checklist_materiales (RF08 - Reemplazo del reporte en Word AT/BT)
CREATE TABLE IF NOT EXISTS checklist_materiales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL UNIQUE REFERENCES tickets(id) ON DELETE CASCADE,
    tipo_tension TEXT NOT NULL CHECK (tipo_tension IN ('AT', 'BT')),
    items_verificados_json TEXT NOT NULL,
    total_items INTEGER NOT NULL,
    kit_contingencia_ok INTEGER NOT NULL DEFAULT 0,
    kb_sugerido TEXT,
    created_at DATETIME NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 9. TABLA: problemas_rca (RF11 - Gestión de Problemas, 5 Porqués e Ishikawa)
CREATE TABLE IF NOT EXISTS problemas_rca (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT UNIQUE NOT NULL,
    titulo TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    categoria_id INTEGER REFERENCES categorias(id),
    ci_afectado_id INTEGER REFERENCES elementos_configuracion(id),
    responsable_id INTEGER REFERENCES usuarios(id),
    estado TEXT NOT NULL DEFAULT 'Investigación',
    prioridad TEXT NOT NULL DEFAULT 'Alta',
    incidentes_vinculados INTEGER NOT NULL DEFAULT 0,
    cinco_porques_json TEXT NOT NULL,
    causa_raiz_ishikawa TEXT NOT NULL,
    workaround_kedb TEXT,
    accion_definitiva TEXT,
    kb_articulo_id INTEGER REFERENCES articulos_conocimiento(id),
    created_at DATETIME NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at DATETIME NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 10. TABLA: historial_ticket (Auditoría Inmutable y Trazabilidad)
CREATE TABLE IF NOT EXISTS historial_ticket (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    accion TEXT NOT NULL,
    estado_anterior TEXT,
    estado_nuevo TEXT,
    comentario TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 11. TABLA: solicitudes_cambio_rfc (RF12 - Gestión de Cambios y Comité CAB)
CREATE TABLE IF NOT EXISTS solicitudes_cambio_rfc (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    codigo TEXT UNIQUE NOT NULL,
    titulo TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    justificacion TEXT NOT NULL,
    ci_afectado_id INTEGER REFERENCES elementos_configuracion(id),
    solicitante_id INTEGER REFERENCES usuarios(id),
    responsable_id INTEGER REFERENCES usuarios(id),
    aprobador_cab_id INTEGER REFERENCES usuarios(id),
    impacto TEXT NOT NULL,
    riesgo TEXT NOT NULL,
    prioridad TEXT NOT NULL,
    estado TEXT NOT NULL DEFAULT 'Pendiente CAB',
    fecha_propuesta_inicio DATETIME,
    fecha_propuesta_fin DATETIME,
    plan_implementacion TEXT NOT NULL,
    plan_reversion TEXT NOT NULL,
    resultado TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices de rendimiento
CREATE INDEX IF NOT EXISTS idx_tickets_estado ON tickets(estado);
CREATE INDEX IF NOT EXISTS idx_tickets_prioridad ON tickets(prioridad);
CREATE INDEX IF NOT EXISTS idx_tickets_solicitante ON tickets(solicitante_id);
CREATE INDEX IF NOT EXISTS idx_tickets_asignado ON tickets(asignado_a_id);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at);
CREATE INDEX IF NOT EXISTS idx_historial_ticket ON historial_ticket(ticket_id);
CREATE INDEX IF NOT EXISTS idx_kb_categoria ON articulos_conocimiento(categoria_id);
CREATE INDEX IF NOT EXISTS idx_cmdb_barras ON elementos_configuracion(codigo_barras);
CREATE INDEX IF NOT EXISTS idx_problemas_estado ON problemas_rca(estado);
CREATE INDEX IF NOT EXISTS idx_rfc_estado ON solicitudes_cambio_rfc(estado);
