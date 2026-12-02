-- ====================================================================
-- SISTEMA DE GESTIÓN DE SERVICIOS TI - ELECTRO DUNAS S.A.A.
-- Datos Iniciales de Operación y Validación Académica (DML)
-- Credenciales de demostración para todos los usuarios: Password123!
-- ====================================================================

-- 1. ROLES
INSERT OR REPLACE INTO roles (id, nombre, descripcion) VALUES
('admin', 'Administrador TI / Jefatura', 'Control total, gobierno ITIL, usuarios, categorías, SLA, CAB y KPIs'),
('agente_n1', 'Service Desk / Soporte N1', 'Punto Único de Contacto (SPOC), clasificación, prioridad, FCR y escalamiento'),
('especialista_n2', 'Especialista Técnico N2', 'Resolución avanzada en Redes, Atención de Fallas y Seguridad, RCA y RFC'),
('proveedor_n3', 'Proveedor Externo N3', 'Soporte especializado externo bajo contrato (Sistema Comercial, Enlaces WAN)'),
('usuario', 'Usuario Final / Cuadrilla', 'Colaboradores administrativos, comerciales y cuadrillas técnicas TCT');

-- 2. USUARIOS (PBKDF2-SHA512 250 000 iteraciones, password: Password123!)
INSERT OR REPLACE INTO usuarios (id, username, password_hash, salt, nombre_completo, email, telefono, rol, grupo_especialidad, sede, activo) VALUES
(1, 'admin.ti', 'd3e7785e626fb3fa5ec7e297ef799a23cabe136cc6176656fb34cb8c0c29bbcc60dd00b0d0e7980987ed4cb7785b55d64457f4f6400100b184a5966dbc1442f1', 'fb3f9cb6d33697d35f750aa2d1b0b9cd', 'Ing. Carlos Mendoza Poma', 'cmendoza@electrodunas.com.pe', '956100101', 'admin', 'Jefatura TI', 'Sede Central Ica', 1),
(2, 'valeria.n1', 'd3e7785e626fb3fa5ec7e297ef799a23cabe136cc6176656fb34cb8c0c29bbcc60dd00b0d0e7980987ed4cb7785b55d64457f4f6400100b184a5966dbc1442f1', 'fb3f9cb6d33697d35f750aa2d1b0b9cd', 'Valeria Ríos Cárdenas', 'vrios@electrodunas.com.pe', '956100102', 'agente_n1', 'Service Desk', 'Sede Central Ica', 1),
(3, 'jorge.n2redes', 'd3e7785e626fb3fa5ec7e297ef799a23cabe136cc6176656fb34cb8c0c29bbcc60dd00b0d0e7980987ed4cb7785b55d64457f4f6400100b184a5966dbc1442f1', 'fb3f9cb6d33697d35f750aa2d1b0b9cd', 'Jorge Peña Salazar', 'jpena@electrodunas.com.pe', '956100103', 'especialista_n2', 'Redes', 'Sede Central Ica', 1),
(4, 'miguel.n2fallas', 'd3e7785e626fb3fa5ec7e297ef799a23cabe136cc6176656fb34cb8c0c29bbcc60dd00b0d0e7980987ed4cb7785b55d64457f4f6400100b184a5966dbc1442f1', 'fb3f9cb6d33697d35f750aa2d1b0b9cd', 'Miguel Huamán Quispe', 'mhuaman@electrodunas.com.pe', '956100104', 'especialista_n2', 'Atención de fallas', 'Sede Central Ica', 1),
(5, 'elena.n2seg', 'd3e7785e626fb3fa5ec7e297ef799a23cabe136cc6176656fb34cb8c0c29bbcc60dd00b0d0e7980987ed4cb7785b55d64457f4f6400100b184a5966dbc1442f1', 'fb3f9cb6d33697d35f750aa2d1b0b9cd', 'Elena Soto Armas', 'esoto@electrodunas.com.pe', '956100105', 'especialista_n2', 'Seguridad', 'Sede Central Ica', 1),
(6, 'soporte.n3sap', 'd3e7785e626fb3fa5ec7e297ef799a23cabe136cc6176656fb34cb8c0c29bbcc60dd00b0d0e7980987ed4cb7785b55d64457f4f6400100b184a5966dbc1442f1', 'fb3f9cb6d33697d35f750aa2d1b0b9cd', 'Soporte Consultoría Comercial N3', 'soporte.n3@partnerit.pe', '012003000', 'proveedor_n3', 'Proveedor Externo', 'Remoto / Lima', 1),
(7, 'cuadrilla.pisco', 'd3e7785e626fb3fa5ec7e297ef799a23cabe136cc6176656fb34cb8c0c29bbcc60dd00b0d0e7980987ed4cb7785b55d64457f4f6400100b184a5966dbc1442f1', 'fb3f9cb6d33697d35f750aa2d1b0b9cd', 'José Ramos (Cuadrilla TCT Pisco)', 'jramos@electrodunas.com.pe', '956100107', 'usuario', 'Operaciones TCT', 'Pisco', 1),
(8, 'cuadrilla.palpa', 'd3e7785e626fb3fa5ec7e297ef799a23cabe136cc6176656fb34cb8c0c29bbcc60dd00b0d0e7980987ed4cb7785b55d64457f4f6400100b184a5966dbc1442f1', 'fb3f9cb6d33697d35f750aa2d1b0b9cd', 'Raúl Alarcón (Cuadrilla TCT Palpa)', 'ralarcon@electrodunas.com.pe', '956100108', 'usuario', 'Operaciones TCT', 'Palpa', 1),
(9, 'maria.comercial', 'd3e7785e626fb3fa5ec7e297ef799a23cabe136cc6176656fb34cb8c0c29bbcc60dd00b0d0e7980987ed4cb7785b55d64457f4f6400100b184a5966dbc1442f1', 'fb3f9cb6d33697d35f750aa2d1b0b9cd', 'María Gómez (Caja y Cobranza)', 'mgomez@electrodunas.com.pe', '956100109', 'usuario', 'Comercial', 'Chincha', 1),
(10, 'patricia.contable', 'd3e7785e626fb3fa5ec7e297ef799a23cabe136cc6176656fb34cb8c0c29bbcc60dd00b0d0e7980987ed4cb7785b55d64457f4f6400100b184a5966dbc1442f1', 'fb3f9cb6d33697d35f750aa2d1b0b9cd', 'Patricia Flores (Finanzas)', 'pflores@electrodunas.com.pe', '956100110', 'usuario', 'Administración y Finanzas', 'Sede Central Ica', 1);

-- 3. CATEGORÍAS DE SERVICIO
INSERT OR REPLACE INTO categorias (id, codigo, nombre, tipo, descripcion) VALUES
(1, 'CAT-RED-ELEC', 'Red Eléctrica y Postes (AT/BT)', 'AMBOS', 'Fallas en postes, líneas de alta/baja tensión, solicitudes de material AT/BT y cortes programados'),
(2, 'CAT-SYS-COB', 'Sistema de Cobranza y Recibos', 'AMBOS', 'Incidencias en facturación, emisión de recibos de luz, pagos de clientes y cuadre comercial'),
(3, 'CAT-SYS-CNT', 'Sistema Contable Corporativo', 'AMBOS', 'Módulos de contabilidad, conciliación de agencias, compras y cierres financieros'),
(4, 'CAT-APP-CAMPO', 'Aplicación Móvil de Campo', 'AMBOS', 'App en terminales de cuadrillas TCT, modo offline y sincronización de órdenes de trabajo'),
(5, 'CAT-HW-PERIF', 'Hardware, Estaciones y Código de Barras', 'AMBOS', 'Computadoras, laptops, impresoras de recibos, celulares corporativos y lectores de barras'),
(6, 'CAT-RED-COM', 'Conectividad WAN / VPN Sedes', 'INCIDENTE', 'Enlaces fibra/microondas entre Ica, Chincha, Pisco, Nazca, Palpa, Huancavelica y Ayacucho'),
(7, 'CAT-ACC-SEG', 'Gestión de Cuentas y Accesos', 'SOLICITUD', 'Altas de usuario, asignación de perfiles RBAC, restablecimiento de clave y revocaciones');

-- 4. ELEMENTOS DE CONFIGURACIÓN (CMDB CON CÓDIGO DE BARRAS)
INSERT OR REPLACE INTO elementos_configuracion (id, codigo_activo, codigo_barras, nombre, tipo, descripcion, ubicacion, responsable_id, criticidad, estado) VALUES
(1, 'CI-SRV-001', '775019200011', 'Servidor Principal Comercial (Cobranza)', 'Hardware', 'Servidor de producción del aplicativo y BD de cobranza y emisión de recibos', 'Data Center Ica', 3, 'Alta', 'Operativo'),
(2, 'CI-SW-COB01', '775019200012', 'Sistema de Cobranza y Recibos v4.8', 'Software', 'Plataforma central para cálculo tarifario Osinergmin y recaudación de +250 000 clientes', 'Data Center Ica', 3, 'Alta', 'Operativo'),
(3, 'CI-SW-CONT1', '775019200013', 'Sistema Contable Corporativo', 'Software', 'Sistema contable, financiero y tributario (SUNAT)', 'Data Center Ica', 3, 'Alta', 'Operativo'),
(4, 'CI-APP-MOV2', '775019200021', 'App Móvil de Técnicos de Campo v3.4', 'Software', 'Aplicativo Android para cuadrillas TCT con soporte offline', 'Dispositivos de Campo', 4, 'Media', 'Operativo'),
(5, 'CI-HW-PC104', '775019201104', 'Terminal de Cobranza Agencia Chincha #1', 'Hardware', 'PC corporativa con lector de código de barras e impresora de recibos', 'Agencia Chincha', 5, 'Media', 'Operativo'),
(6, 'CI-HW-CEL08', '775019202008', 'Terminales Móviles Cuadrilla TCT Palpa', 'Hardware', 'Celulares/tablets corporativos asignados a supervisores de campo', 'Sede Palpa', 5, 'Media', 'Operativo'),
(7, 'CI-WAN-015', '775019203015', 'Enlace Microondas y WAN Sedes Provinciales', 'Red', 'Ruteo, firewall y enlace de datos hacia Palpa, Nazca, Huancavelica y Ayacucho', 'Troncal Sur / Torre Palpa', 3, 'Alta', 'Operativo'),
(8, 'CI-MAT-AT12', '775019204012', 'Kit de Materiales Alta y Baja Tensión (AT-01)', 'Material/Insumo', 'Aisladores poliméricos 22.9kV/60kV, conectores bimetálicos, cable AAAC y fusibles tipo K', 'Almacén Central Ica / Sedes', 4, 'Alta', 'Operativo'),
(9, 'CI-SYS-BAR01', '775019205001', 'Sistema de Control por Código de Barras', 'Servicio', 'Registro digital de inventario de hardware y trazabilidad de salida de materiales', 'Sede Central Ica', 5, 'Alta', 'Operativo');

-- 5. CONFIGURACIÓN DE SLA (P1 a P4 + Buffer Geográfico +24h Zonas Alejadas)
INSERT OR REPLACE INTO configuracion_sla (id, prioridad, tipo_ticket, tiempo_respuesta_horas, tiempo_resolucion_horas, buffer_zona_alejada_horas, descripcion) VALUES
(1, 'P1', 'INCIDENTE', 0.5, 4.0, 24.0, 'P1 Crítica: Caída de poste con riesgo eléctrico o caída total del Sistema de Cobranza (guardia 24/7)'),
(2, 'P2', 'INCIDENTE', 1.0, 16.0, 24.0, 'P2 Alta: Falla en app móvil de cuadrilla, error parcial de facturación o falla en sede cercana (2 días háb.)'),
(3, 'P3', 'INCIDENTE', 4.0, 16.0, 24.0, 'P3 Media: Incidente de impacto moderado en equipo o sede cercana (2 días háb.)'),
(4, 'P4', 'INCIDENTE', 24.0, 24.0, 24.0, 'P4 Baja / Zona Alejada: Atención programada o traslado a zona alejada (hasta 3 días háb.)'),
(5, 'P2', 'SOLICITUD', 2.0, 16.0, 24.0, 'Solicitud Alta: Aprovisionamiento urgente o material crítico de mantenimiento AT/BT'),
(6, 'P3', 'SOLICITUD', 4.0, 24.0, 24.0, 'Solicitud Estándar: Creación de usuarios, instalación de software, configuración de equipos'),
(7, 'P4', 'SOLICITUD', 24.0, 48.0, 24.0, 'Solicitud Programada: Corte programado de corriente (48 h anticipación) o periféricos');

-- 6. ARTÍCULOS DE LA BASE DE CONOCIMIENTO (KEDB & BOT N0)
INSERT OR REPLACE INTO articulos_conocimiento (id, codigo, titulo, categoria_id, ci_afectado_id, sintomas, causa_raiz, solucion_paso_a_paso, lista_materiales_requeridos, habilitado_bot_n0, autor_id, visitas, veces_utilizado, created_at) VALUES
(1, 'KB-RED-001', 'Protocolo y Checklist Obligatorio de Materiales AT/BT Previo al Despacho (Kit AT-01)', 1, 8,
'Cuadrilla acude a limpieza de línea de alta tensión en zona alejada y descubre falla no prevista sin material en sitio, generando demoras de 2 a 3 días.',
'Despacho basado solo en solicitud libre en Word sin verificación previa ni kit preventivo de contingencia.',
'1. Verificar tipo de línea (Alta Tensión 22.9/60 kV o Baja Tensión) antes de salir de sede.
2. Completar el Checklist Digital AT/BT (RF08) en ElectroDesk TI con los 6 ítems críticos obligatorios.
3. Embarcar el Kit de Contingencia AT-01: 3 aisladores poliméricos, 6 conectores bimetálicos, 50 m conductor AAAC y fusibles tipo K.
4. Confirmar validación fotográfica previa si existe soporte N1 local en la provincia.
5. Al cierre del ticket, registrar el material realmente utilizado frente al estimado.',
'EPP dieléctrico certificado, 3 aisladores poliméricos 22.9/60kV, 6 conectores bimetálicos, 50 m cable AAAC, pértiga y fusibles tipo K.',
1, 4, 78, 19, datetime('now', 'localtime', '-20 days')),

(2, 'KB-COB-001', 'Resolución de Error de Sincronización y Bloqueo en Emisión de Recibos de Luz', 2, 1,
'Pago realizado por cliente no se refleja en el recibo o la ventanilla muestra error de bloqueo de sesión en Sistema de Cobranza.',
'Desfase en cola de sincronización de recaudación o sesión SLEEP LOCK huérfana en CI-SRV-001.',
'1. Indicar al cajero que NO reinicie la PC para evitar saltos en la numeración de boletas.
2. Ingresar a la consola administrativa de CI-SRV-001 y verificar estado del conector de recaudación.
3. Liberar sesión SLEEP LOCK y re-procesar lote de conciliación por ID de suministro.
4. Solicitar al cajero actualizar (F5) y emitir el duplicado validado del recibo.',
'Acceso VPN administrativo, consola CI-SRV-001.',
1, 3, 54, 12, datetime('now', 'localtime', '-15 days')),

(3, 'KB-CAMPO-001', 'Recuperación de Modo Offline en App Móvil de Cuadrillas TCT en Zonas sin Cobertura', 4, 4,
'La app móvil en Huancavelica, Ayacucho o límites de Palpa no carga órdenes de trabajo ni permite adjuntar fotos del poste.',
'Pérdida intermitente de señal celular rural y saturación de caché tras 3 intentos fallidos de handshake.',
'1. Activar el interruptor "Modo Trabajo Fuera de Línea (Offline)" en el menú superior de CI-APP-MOV2.
2. Registrar el acta, código de barras del poste y evidencias fotográficas en la base local del terminal CI-HW-CEL08.
3. Al retornar a cobertura 4G o Wi-Fi de la agencia provincial, presionar "Sincronizar Lote Pendiente".
4. Confirmar cambio de estado del ticket a "Sincronizado" en ElectroDesk TI.',
'Terminal móvil corporativo CI-HW-CEL08 con mínimo 2 GB libres.',
1, 2, 41, 9, datetime('now', 'localtime', '-10 days')),

(4, 'KB-ACC-001', 'Restablecimiento Seguro de Contraseña y Desbloqueo de Cuenta Corporativa (Autoservicio N0)', 7, 9,
'Colaborador bloquea su cuenta tras 3 intentos fallidos o requiere restablecimiento urgente de contraseña.',
'Caducidad periódica de credencial de 90 días o ingreso erróneo reiterado.',
'1. Validar identidad del titular mediante correo corporativo y código OTP al celular registrado en CMDB.
2. Verificar que la cuenta no corresponda a un cese reportado por RR.HH.
3. Generar contraseña temporal que cumpla política (mínimo 8 caracteres, mayúscula, número y símbolo).
4. Forzar cambio obligatorio de contraseña en el primer inicio de sesión (SLA ≤ 30 min; ≤ 5 min por Bot N0).',
'Consola de Directorio Activo / Bot N0 de ElectroDesk TI.',
1, 5, 96, 27, datetime('now', 'localtime', '-25 days')),

(5, 'KB-CORTE-001', 'Procedimiento Digital de Solicitud de Corte Programado de Corriente (Reemplazo Word)', 1, 8,
'Supervisores TCT necesitan coordinar un corte programado para mantenimiento de subestación o cambio de poste.',
'Trámite antes redactado en formato libre de Microsoft Word sin antelación uniforme ni aprobación trazable.',
'1. Registrar en ElectroDesk TI una Solicitud (REQ) en categoría Red Eléctrica con 48 horas de anticipación.
2. Indicar circuito afectado, código de poste/CI, ventana horaria y cantidad estimada de clientes afectados.
3. Completar el Checklist AT/BT obligatorio (RF08) para asegurar materiales completos antes del corte.
4. Obtener aprobación digital de Jefatura de Operaciones y emitir aviso regulatorio Osinergmin.',
'Formulario digital REQ en ElectroDesk TI y Checklist AT/BT aprobado.',
1, 4, 38, 11, datetime('now', 'localtime', '-8 days'));

-- 7. TICKETS (10 casos reales que cubren TODOS los estados, prioridades, SLA y zonas)
INSERT OR REPLACE INTO tickets (
    id, codigo, titulo, descripcion, tipo, categoria_id, ci_id, solicitante_id, asignado_a_id,
    impacto, urgencia, prioridad, estado, es_zona_alejada, sede_incidente,
    nivel_escalamiento, proveedor_escalado, motivo_escalamiento,
    created_at, updated_at, fecha_limite_respuesta, fecha_limite_resolucion,
    fecha_primera_respuesta, fecha_resolucion, fecha_cierre,
    sla_pausado, fecha_inicio_pausa, segundos_pausados,
    resolucion_primer_contacto, es_recurrente, puntuacion_satisfaccion, comentario_satisfaccion,
    solucion_aplicada, material_real_utilizado, hubo_falta_material, kb_articulo_id
) VALUES
-- 1. P1 En Proceso (Zona Alejada Palpa - Dentro del SLA - Con Checklist AT verificado)
(1, 'INC-2026-0001', 'Caída de poste de media tensión en alimentador Palpa tramo Km 398',
'Impacto vehicular derriba poste de concreto 13m afectando el suministro de 1 200 clientes rurales en Palpa. Cuadrilla despachada con Kit AT-01 verificado.',
'INCIDENTE', 1, 8, 8, 4,
'Alto', 'Alta', 'P1', 'En Proceso', 1, 'Palpa',
'N2', NULL, 'Escalado a Atención de Fallas N2 para maniobra de emergencia y reposición de poste',
datetime('now', 'localtime', '-2 hours'), datetime('now', 'localtime', '-20 minutes'), datetime('now', 'localtime', '-90 minutes'), datetime('now', 'localtime', '+26 hours'),
datetime('now', 'localtime', '-110 minutes'), NULL, NULL,
0, NULL, 0,
0, 0, NULL, NULL, NULL, NULL, 0, 1),

-- 2. P1 Cerrado en tiempo (Cobranza Ica - SLA Cumplido - CSAT 5)
(2, 'INC-2026-0002', 'Interrupción en emisión de recibos de luz del Sistema Comercial Ica',
'Ventanillas de sede central reportan bloqueo en la emisión de boletas durante pico de recaudación.',
'INCIDENTE', 2, 1, 9, 3,
'Alto', 'Alta', 'P1', 'Cerrado', 0, 'Sede Central Ica',
'N2', NULL, 'Intervención directa de Grupo de Redes N2 sobre CI-SRV-001',
datetime('now', 'localtime', '-5 days'), datetime('now', 'localtime', '-4 days'), datetime('now', 'localtime', '-5 days', '+30 minutes'), datetime('now', 'localtime', '-5 days', '+4 hours'),
datetime('now', 'localtime', '-5 days', '+15 minutes'), datetime('now', 'localtime', '-5 days', '+2 hours'), datetime('now', 'localtime', '-4 days'),
0, NULL, 0,
0, 0, 5, 'Excelente rapidez, se evitó colas de clientes en agencia.',
'Se liberaron sesiones SLEEP LOCK y se reinició el conector de recaudación siguiendo KB-COB-001.', NULL, 0, 2),

-- 3. P2 Pausado por Espera de Materiales (Zona Alejada Nazca - Demostración pausa SLA y recurrencia)
(3, 'INC-2026-0003', 'Reposición de cadena de aisladores 22.9kV en línea de alta tensión Nazca',
'Durante limpieza programada de aisladores en tramo remoto de Nazca se detectó fractura estructural en 2 cadenas. SLA congelado en espera de traslado desde almacén.',
'INCIDENTE', 1, 8, 8, 4,
'Medio', 'Media', 'P2', 'En Espera de Materiales', 1, 'Nazca',
'N2', NULL, 'Pausa de SLA por traslado de aisladores adicionales desde almacén Ica',
datetime('now', 'localtime', '-26 hours'), datetime('now', 'localtime', '-2 hours'), datetime('now', 'localtime', '-25 hours'), datetime('now', 'localtime', '+14 hours'),
datetime('now', 'localtime', '-25.5 hours'), NULL, NULL,
1, datetime('now', 'localtime', '-16 hours'), 57600,
0, 1, NULL, NULL, NULL, NULL, 1, 1),

-- 4. P3 Cerrado FCR en Primer Contacto N1 (Lector de barras Chincha - CSAT 5)
(4, 'INC-2026-0004', 'Falla de lectura en escáner de código de barras de Caja Chincha #1',
'El lector láser de recibos en CI-HW-PC104 no reconoce el código de barras de los recibos de luz.',
'INCIDENTE', 5, 5, 9, 2,
'Bajo', 'Media', 'P3', 'Cerrado', 0, 'Chincha',
'N1', NULL, NULL,
datetime('now', 'localtime', '-3 days'), datetime('now', 'localtime', '-2 days'), datetime('now', 'localtime', '-3 days', '+4 hours'), datetime('now', 'localtime', '-3 days', '+16 hours'),
datetime('now', 'localtime', '-3 days', '+20 minutes'), datetime('now', 'localtime', '-3 days', '+1 hour'), datetime('now', 'localtime', '-2 days'),
0, NULL, 0,
1, 0, 5, 'Resuelto en la primera llamada sin interrumpir la atención.',
'Se recalibró el lector óptico y se actualizó el driver USB remotamente desde Mesa N1.', NULL, 0, NULL),

-- 5. P1 Escalado a N3 Proveedor Externo (Enlace WAN Palpa - Dentro del SLA)
(5, 'INC-2026-0005', 'Intermitencia crítica (35 % pérdida de paquetes) en enlace WAN Ica–Palpa',
'Degradación severa en enlace microondas que afecta el sistema de cobranza y sincronización de órdenes en agencia Palpa.',
'INCIDENTE', 6, 7, 1, 6,
'Medio', 'Alta', 'P1', 'En Proceso', 1, 'Palpa',
'N3', 'Operador Telecomunicaciones WAN (N3)', 'Falla física en repetidora externa fuera del alcance interno',
datetime('now', 'localtime', '-6 hours'), datetime('now', 'localtime', '-40 minutes'), datetime('now', 'localtime', '-5.5 hours'), datetime('now', 'localtime', '+22 hours'),
datetime('now', 'localtime', '-5.8 hours'), NULL, NULL,
0, NULL, 0,
0, 1, NULL, NULL, NULL, NULL, 0, NULL),

-- 6. P2 Próximo a Vencer (SEMÁFORO ÁMBAR: ~87% consumido - Queda ~1h 10m!)
(6, 'INC-2026-0006', 'Desfase de sincronización de pagos en agentes externos de Agencia Pisco',
'Lote nocturno de pagos en agentes externos no refleja abonos en 18 suministros comerciales de Pisco.',
'INCIDENTE', 2, 2, 9, 3,
'Medio', 'Media', 'P2', 'En Proceso', 0, 'Pisco',
'N2', NULL, 'Escalado preventivamente a N2 Redes al superar 80 % de consumo SLA',
datetime('now', 'localtime', '-9 hours'), datetime('now', 'localtime', '-15 minutes'), datetime('now', 'localtime', '-8 hours'), datetime('now', 'localtime', '+70 minutes'),
datetime('now', 'localtime', '-8.5 hours'), NULL, NULL,
0, NULL, 0,
0, 1, NULL, NULL, NULL, NULL, 0, 2),

-- 7. P2 SLA Incumplido (SEMÁFORO ROJO - Demostración de alerta crítica de brecha SLA)
(7, 'INC-2026-0007', 'Descuadre en consolidación contable mensual de agencias provinciales',
'Retraso en la generación del asiento consolidado del cierre mensual entre Sistema Comercial y Contable.',
'INCIDENTE', 3, 3, 10, 3,
'Medio', 'Media', 'P2', 'En Proceso', 0, 'Sede Central Ica',
'N2', NULL, 'Brecha de SLA reportada a Jefatura TI por auditoría manual de registros',
datetime('now', 'localtime', '-36 hours'), datetime('now', 'localtime', '-1 hour'), datetime('now', 'localtime', '-35 hours'), datetime('now', 'localtime', '-4 hours'),
datetime('now', 'localtime', '-35.5 hours'), NULL, NULL,
0, NULL, 0,
0, 0, NULL, NULL, NULL, NULL, 0, NULL),

-- 8. REQ Solicitud Resuelta pendiente de Validación/CSAT por Usuario (Cuadrilla Pisco)
(8, 'REQ-2026-0001', 'Aprovisionamiento de 3 terminales Android con App de Campo v3.4 en Pisco',
'Configuración de perfiles, modo offline y etiquetado con código de barras para nueva cuadrilla TCT en Pisco.',
'SOLICITUD', 4, 4, 7, 2,
'Medio', 'Media', 'P3', 'Resuelto', 0, 'Pisco',
'N1', NULL, NULL,
datetime('now', 'localtime', '-2 days'), datetime('now', 'localtime', '-4 hours'), datetime('now', 'localtime', '-2 days', '+4 hours'), datetime('now', 'localtime', '-2 days', '+24 hours'),
datetime('now', 'localtime', '-2 days', '+1 hour'), datetime('now', 'localtime', '-2 days', '+18 hours'), NULL,
0, NULL, 0,
1, 0, NULL, NULL,
'Se instaló App Móvil v3.4 con modo offline activado (KB-CAMPO-001) y se registraron los 3 códigos de barras en CMDB.', NULL, 0, 3),

-- 9. REQ Solicitud de Acceso Cerrada (Gestión de Accesos RBAC - Chincha - CSAT 5)
(9, 'REQ-2026-0002', 'Alta de cuenta RBAC y perfil de Caja Comercial para reemplazo en Chincha',
'Creación de usuario bajo principio de mínimo privilegio con aprobación del Propietario del Sistema Comercial.',
'SOLICITUD', 7, 9, 9, 5,
'Bajo', 'Baja', 'P4', 'Cerrado', 0, 'Chincha',
'N1', NULL, NULL,
datetime('now', 'localtime', '-6 days'), datetime('now', 'localtime', '-5 days'), datetime('now', 'localtime', '-6 days', '+24 hours'), datetime('now', 'localtime', '-6 days', '+48 hours'),
datetime('now', 'localtime', '-6 days', '+2 hours'), datetime('now', 'localtime', '-6 days', '+6 hours'), datetime('now', 'localtime', '-5 days'),
0, NULL, 0,
1, 0, 5, 'Acceso habilitado con credenciales seguras el mismo día.',
'Cuenta creada en Directorio Activo bajo perfil Cajeros_Comercial sin permisos de anulación contable (segregación de funciones).', NULL, 0, 4),

-- 10. REQ Solicitud de Corte Programado y Materiales AT (Huancavelica - Con Checklist AT verificado)
(10, 'REQ-2026-0003', 'Solicitud de corte programado y Kit AT-01 para mantenimiento en Huancavelica',
'Solicitud digital estructurada (reemplaza reporte Word) para cambio preventivo de aisladores en alimentador andino.',
'SOLICITUD', 1, 8, 8, 4,
'Medio', 'Baja', 'P3', 'Asignado', 1, 'Huancavelica',
'N2', NULL, 'Verificación previa de Kit AT-01 aprobada; en coordinación con Operaciones',
datetime('now', 'localtime', '-5 hours'), datetime('now', 'localtime', '-1 hour'), datetime('now', 'localtime', '-1 hour'), datetime('now', 'localtime', '+43 hours'),
datetime('now', 'localtime', '-4 hours'), NULL, NULL,
0, NULL, 0,
0, 0, NULL, NULL, NULL, NULL, 0, 5);

-- 8. CHECKLIST OBLIGATORIO DE MATERIALES AT/BT (RF08)
INSERT OR REPLACE INTO checklist_materiales (id, ticket_id, tipo_tension, items_verificados_json, total_items, kit_contingencia_ok, kb_sugerido, created_at) VALUES
(1, 1, 'AT', '["EPP dieléctrico clase 3 y pértiga verificados","Aisladores poliméricos 22.9kV/60kV (3 uds) embarcados","Conectores bimetálicos y grapas de anclaje (6 uds)","Conductor AAAC de repuesto (50 m) y fusibles tipo K","Validación previa de alcance y fotos del punto de falla","Kit de Contingencia AT-01 completo en unidad móvil"]', 6, 1, 'KB-RED-001', datetime('now', 'localtime', '-2 hours')),
(2, 10, 'AT', '["EPP dieléctrico clase 3 y pértiga verificados","Aisladores poliméricos 22.9kV/60kV (3 uds) embarcados","Conectores bimetálicos y grapas de anclaje (6 uds)","Conductor AAAC de repuesto (50 m) y fusibles tipo K","Validación previa de alcance y fotos del punto de falla","Kit de Contingencia AT-01 completo en unidad móvil"]', 6, 1, 'KB-RED-001', datetime('now', 'localtime', '-5 hours'));

-- 9. GESTIÓN DE PROBLEMAS Y ANÁLISIS DE CAUSA RAÍZ (RF11 - 5 Porqués e Ishikawa)
INSERT OR REPLACE INTO problemas_rca (
    id, codigo, titulo, descripcion, categoria_id, ci_afectado_id, responsable_id,
    estado, prioridad, incidentes_vinculados, cinco_porques_json, causa_raiz_ishikawa,
    workaround_kedb, accion_definitiva, kb_articulo_id, created_at, updated_at
) VALUES
(1, 'PRB-2026-001', 'Insuficiencia recurrente de material en mantenimiento de alta tensión en zonas alejadas',
'Las cuadrillas TCT se desplazan a zonas alejadas (Nazca, Palpa, Huancavelica) para limpieza de líneas AT y al hallar fallas no previstas carecen de repuestos en sitio, generando demoras de 2 a 3 días.',
1, 8, 4, 'Error Conocido', 'Alta', 4,
'["1. ¿Por qué demora 2 a 3 días? Porque al limpiar líneas AT se hallan fallas no previstas sin material disponible en sitio.","2. ¿Por qué no llevan material de contingencia? Porque almacén despacha solo para limpieza simple sin kit preventivo.","3. ¿Por qué no se valida el alcance previo? Porque no existía un checklist estándar ni validación fotográfica previa.","4. ¿Por qué no existía checklist? Porque el sector TCT enviaba reportes libres en Microsoft Word sin campos obligatorios.","5. Causa Raíz: Ausencia de plataforma Service Desk y KEDB que vincule tickets, CMDB e historial de materiales consumidos."]',
'Método: Solicitud libre en Word sin checklist | Material: Sin stock pre-posicionado en sedes alejadas | Medio ambiente: Distancias >100 km hacia Huancavelica/Ayacucho | Medición: Sin registro de material estimado vs. real.',
'Embarque obligatorio del Kit de Contingencia AT-01 (KB-RED-001) en toda salida a provincia.',
'Bloqueo obligatorio mediante Checklist Digital AT/BT (RF08) en ElectroDesk TI y pre-posicionamiento de kits en sedes provinciales.',
1, datetime('now', 'localtime', '-18 days'), datetime('now', 'localtime', '-2 days')),

(2, 'PRB-2026-002', 'Desfase recurrente en sincronización de recaudación de agencias provinciales',
'Se presentan bloqueos temporales de sesiones y demoras en el reflejo de pagos realizados en agentes externos durante cierres mensuales.',
2, 1, 3, 'Causa Raíz Identificada', 'Alta', 3,
'["1. ¿Por qué no se reflejan los pagos al instante? Porque la cola del conector comercial queda retenida.","2. ¿Por qué se retiene la cola? Porque microcortes en enlaces WAN provinciales dejan sesiones SLEEP LOCK huérfanas.","3. ¿Por qué las sesiones no se liberan solas? Porque el módulo v4.2 carecía de timeout automático de pool.","4. ¿Por qué no se actualizó antes? Porque los cambios carecían de registro formal RFC y monitoreo de brechas.","5. Causa Raíz: Falta de control formal de cambios (RFC) y timeout de reconexión automática en CI-SW-COB01."]',
'Máquina: Enlace microondas intermitente en sedes sur | Método: Liberación manual de bloqueos | Software: Pool de conexiones sin auto-reconexión en versión previa.',
'Ejecución del procedimiento de liberación SLEEP LOCK documentado en KB-COB-001 sin reiniciar la PC de caja.',
'Despliegue de la versión v4.8 mediante RFC-2026-001 en ventana nocturna con reconexión automática y auditoría de lotes.',
2, datetime('now', 'localtime', '-14 days'), datetime('now', 'localtime', '-1 day'));

-- 10. HISTORIAL DE AUDITORÍA INMUTABLE
INSERT OR REPLACE INTO historial_ticket (ticket_id, usuario_id, accion, estado_anterior, estado_nuevo, comentario, created_at) VALUES
(1, 8, 'CREACION', NULL, 'Nuevo', 'Incidente crítico P1 reportado por cuadrilla TCT Palpa. Checklist AT-01 (6/6 ítems) verificado en RF08.', datetime('now', 'localtime', '-2 hours')),
(1, 2, 'ASIGNACION', 'Nuevo', 'Asignado', 'Prioridad P1 calculada automáticamente (+24h buffer Palpa). Asignado a Miguel Huamán (N2 Atención de Fallas).', datetime('now', 'localtime', '-110 minutes')),
(1, 4, 'CAMBIO_ESTADO', 'Asignado', 'En Proceso', 'Cuadrilla despachada con camión grúa y Kit AT-01 completo rumbo a Km 398.', datetime('now', 'localtime', '-95 minutes')),
(2, 9, 'CREACION', NULL, 'Nuevo', 'Reportado bloqueo de emisión de recibos en Agencia Central Ica.', datetime('now', 'localtime', '-5 days')),
(2, 2, 'ESCALAMIENTO', 'N1', 'N2', 'Escalado inmediato a Jorge Peña (N2 Redes) por impacto comercial P1.', datetime('now', 'localtime', '-5 days', '+15 minutes')),
(2, 3, 'RESOLUCION', 'En Proceso', 'Resuelto', 'Aplicado protocolo KB-COB-001 sobre CI-SRV-001. Emisión normalizada.', datetime('now', 'localtime', '-5 days', '+2 hours')),
(2, 9, 'CIERRE', 'Resuelto', 'Cerrado', 'Validación conforme por usuaria. Calificación CSAT: 5/5 estrellas.', datetime('now', 'localtime', '-4 days')),
(3, 8, 'CREACION', NULL, 'Nuevo', 'Detectada fractura de aisladores 22.9kV en zona remota de Nazca.', datetime('now', 'localtime', '-26 hours')),
(3, 4, 'PAUSA_SLA', 'En Proceso', 'En Espera de Materiales', 'Reloj SLA congelado por traslado de aisladores adicionales desde Almacén Central Ica.', datetime('now', 'localtime', '-16 hours')),
(4, 9, 'CREACION', NULL, 'Nuevo', 'Lector de código de barras sin lectura en Caja Chincha #1.', datetime('now', 'localtime', '-3 days')),
(4, 2, 'RESOLUCION', 'Nuevo', 'Resuelto', 'Resuelto en primer contacto (FCR) por Service Desk N1 mediante calibración remota.', datetime('now', 'localtime', '-3 days', '+1 hour')),
(4, 9, 'CIERRE', 'Resuelto', 'Cerrado', 'Cierre validado con CSAT 5/5 estrellas.', datetime('now', 'localtime', '-2 days')),
(5, 1, 'ESCALAMIENTO', 'N2', 'N3', 'Escalado a Operador Telecomunicaciones WAN (N3) autorizado por Jefatura TI.', datetime('now', 'localtime', '-5 hours')),
(6, 2, 'ESCALAMIENTO', 'N1', 'N2', 'Alerta preventiva Ámbar (≥80 % SLA): derivado a Jorge Peña (N2 Redes) para conciliación prioritaria.', datetime('now', 'localtime', '-90 minutes')),
(7, 3, 'CAMBIO_ESTADO', 'Asignado', 'En Proceso', 'En auditoría de registros contables; brecha de SLA notificada a Jefatura TI.', datetime('now', 'localtime', '-20 hours')),
(8, 2, 'RESOLUCION', 'En Proceso', 'Resuelto', '3 tablets configuradas con App v3.4 Offline y códigos de barras registrados en CMDB. Pendiente CSAT del usuario.', datetime('now', 'localtime', '-4 hours')),
(10, 8, 'CREACION', NULL, 'Nuevo', 'Solicitud digital REQ con Checklist AT-01 (6/6 ítems) completado para corte programado en Huancavelica.', datetime('now', 'localtime', '-5 hours'));

-- 11. GESTIÓN DE CAMBIOS (RFC & COMITÉ CAB)
INSERT OR REPLACE INTO solicitudes_cambio_rfc (
    id, codigo, titulo, descripcion, justificacion, ci_afectado_id, solicitante_id, responsable_id, aprobador_cab_id,
    impacto, riesgo, prioridad, estado, fecha_propuesta_inicio, fecha_propuesta_fin,
    plan_implementacion, plan_reversion, resultado, created_at
) VALUES
(1, 'RFC-2026-001', 'Actualización del Módulo de Facturación y Emisión de Recibos a v4.8',
'Actualización del motor de cálculo tarifario y conector de recaudación en el Sistema Comercial CI-SW-COB01.',
'Eliminar bloqueos de sincronización (PRB-2026-002) y cumplir actualización tarifaria de Osinergmin.',
2, 3, 3, 1,
'Medio', 'Medio', 'Alta', 'Implementado',
datetime('now', 'localtime', '-12 days', '00:30:00'), datetime('now', 'localtime', '-12 days', '03:30:00'),
'1. Pruebas integrales con lote de 500 recibos en pre-producción. 2. Full backup SQL de CI-SRV-001 a las 00:15 h. 3. Despliegue nocturno v4.8 (00:30–02:30 h). 4. Validación de emisión e integración contable.',
'Si a las 02:30 h persiste error crítico, restaurar snapshot y dump SQL tomado a las 00:15 h en 25 minutos, dejando operativo el sistema antes de las 04:00 h.',
'Aprobado por CAB ligero e implementado en ventana nocturna; revisión post-implementación (PIR) conforme sin incidencias.',
datetime('now', 'localtime', '-15 days')),

(2, 'RFC-2026-002', 'Despliegue de Caché Offline Reforzado en App Móvil de Cuadrillas v3.5',
'Actualización del aplicativo CI-APP-MOV2 para incluir captura offline de código de barras de materiales AT/BT y compresión de evidencias fotográficas.',
'Reducir fallas de sincronización en provincias altoandinas (Huancavelica y Ayacucho) y enlazar material real consumido con ElectroDesk TI.',
4, 4, 4, NULL,
'Medio', 'Bajo', 'Alta', 'Pendiente CAB',
datetime('now', 'localtime', '+3 days', '23:00:00'), datetime('now', 'localtime', '+4 days', '02:00:00'),
'1. Pruebas piloto con 3 terminales CI-HW-CEL08 en modo avión. 2. Respaldo de base de datos móvil. 3. Publicación nocturna de APK v3.5 vía MDM corporativo. 4. Validación en primera jornada.',
'Revertir distribución MDM hacia paquete estable v3.4 y mantener cola de sincronización local intacta (< 15 min).',
'Pendiente de evaluación y aprobación formal del Comité de Cambios Ligero (CAB).',
datetime('now', 'localtime', '-2 days'));
