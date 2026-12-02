# Proyecto Final Integrador — Gestión del Servicio TI (ITIL 4) & ElectroDesk ITSM v2.0

[![ITIL 4](https://img.shields.io/badge/Marco-ITIL%204-0B3D59?style=for-the-badge)](docs/Informe_Final_Gestion_Servicio_TI_ElectroDunas.pdf)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.5%20LTS-2E8B57?style=for-the-badge&logo=node.js&logoColor=white)](electrodesk-itsm/)
[![SQLite](https://img.shields.io/badge/SQLite-WAL%2011%20Tablas-8C1D35?style=for-the-badge&logo=sqlite&logoColor=white)](electrodesk-itsm/database/schema.sql)
[![Pruebas](https://img.shields.io/badge/Pruebas%20Automatizadas-30%2F30%20PASS-F28C28?style=for-the-badge)](electrodesk-itsm/test/backend_suite.test.js)

Diseño integral de la **Gestión de Servicios de Tecnologías de Información bajo ITIL 4** e implementación del sistema web funcional **ElectroDesk ITSM v2.0** para la concesionaria de distribución eléctrica **Electro Dunas S.A.A.** (Ica, Huancavelica y Ayacucho).

---

## Datos Académicos

| Campo | Detalle |
|---|---|
| **Institución** | Universidad Tecnológica del Perú (UTP) — Facultad de Ingeniería |
| **Curso** | Gestión del Servicio TI (Proyecto Final Integrador — Semana 18) |
| **Organización** | Electro Dunas S.A.A. (+250 000 clientes · 11 provincias · 3 regiones) |
| **Docente** | Luis Alberto Loo Parian |
| **Integrantes** | Cárdenas García, Guy Aarón · Leandro Huillca, Esteban Rodrigo · Quispe Huallpa, Henry · Soto Armas, Dante Manuel · Trigoso Rojas, Rodrigo Alexander |
| **Fecha y Sede** | Diciembre de 2026 — Ica, Perú |

---

## Entregables del Repositorio

```text
proyecto_electrodunas/
├── README.md
├── .gitignore
├── docs/
│   ├── Informe_Final_Gestion_Servicio_TI_ElectroDunas.docx   # Informe Final APA 7.ª ed. (Cap. I–XIX + Anexos)
│   ├── Informe_Final_Gestion_Servicio_TI_ElectroDunas.pdf    # Versión PDF lista para entrega (75 págs.)
│   ├── Manual_Usuario_ElectroDesk_ITSM.docx                  # Manual de Usuario por Roles RBAC
│   ├── Manual_Usuario_ElectroDesk_ITSM.pdf                   # Versión PDF con capturas reales (17 págs.)
│   ├── Presentacion_Final_ElectroDunas_ITIL.pptx             # Sustentación Final (18 diapositivas ejecutivas)
│   ├── Presentacion_Final_ElectroDunas_ITIL.pdf              # Versión PDF de la sustentación
│   ├── diagramas/                                            # 5 diagramas técnicos en alta resolución (300 DPI)
│   └── evidencias/                                           # Instrumentos originales de levantamiento de campo
│       ├── Entrevista_Area_TI_ElectroDunas.xlsx
│       └── Encuesta_Personal_Operativo_TCT_ElectroDunas.xlsx
└── electrodesk-itsm/                                         # Sistema Web ElectroDesk ITSM v2.0
    ├── package.json
    ├── database/
    │   ├── schema.sql                                        # 11 tablas SQLite normalizadas + 10 índices
    │   ├── seed.sql                                          # Datos piloto realistas (Electro Dunas S.A.A.)
    │   ├── seed.js                                           # Inicializador determinístico
    │   └── electrodesk.db                                    # Base de datos SQLite lista para ejecución
    ├── src/
    │   ├── server.js                                         # Servidor HTTP + MiniRouter nativo (0 deps externas)
    │   ├── config/                                           # Conexión SQLite WAL ACID + Calendario hábil +24h
    │   ├── middlewares/                                      # Autenticación HMAC-SHA256, RBAC, validación, errores
    │   ├── services/                                         # Motor SLA, Workflow ITIL/RF08, KPIs, Auditoría
    │   └── modules/                                          # auth, tickets, problems, kb, cmdb, rfc, common
    ├── public/                                               # SPA HTML5/CSS3/JS modular + Chart.js (7 vistas RBAC)
    └── test/
        └── backend_suite.test.js                             # Suite automatizada de 30 pruebas (100 % PASS)
```

---

## Funcionalidades Clave de ElectroDesk ITSM v2.0 (Más allá de un CRUD)

- **Mesa de Tickets SPOC (N0–N3) y Matriz de Prioridad 3×3:** Cálculo automático de prioridad (`P1`–`P4`) según Impacto × Urgencia y asignación formal auditable (`RF04`).
- **Checklist Obligatorio de Materiales AT/BT (`RF08`):** Bloqueo en frontend y backend (`HTTP 400`) si una cuadrilla intenta registrar fallas de `Red Eléctrica y Postes (AT/BT)` sin verificar los 6 ítems críticos del protocolo `KB-RED-001` y el `Kit de Contingencia AT-01`, reemplazando definitivamente al reporte manual en Word.
- **Motor SLA Inteligente con Buffer Geográfico (+24 h) y Pausa Auditada (`RF07`):** Horario hábil L–V 08:00–18:00, guardia 24/7 para `P1`, extensión automática de `+24 horas` para zonas alejadas (`Nazca`, `Palpa`, `Huancavelica`, `Ayacucho`), congelamiento auditable por *Espera de Materiales* y semáforo visual de 4 estados (`Dentro del SLA`, `Próximo a vencer`, `SLA incumplido`, `SLA Pausado`).
- **Gestión de Problemas RCA (`RF11`):** Análisis de Causa Raíz mediante **5 Porqués** y **Diagrama Ishikawa (6M)** con publicación de soluciones temporales (*workarounds*) en KEDB.
- **Base de Conocimiento (KEDB) y Asistente Virtual Nivel 0 (`RF09`):** Autoservicio instantáneo que sugiere procedimientos y listas de materiales antes de escalar a N1.
- **Inventario CMDB Integrado por Código de Barras (`RF13`):** Búsqueda inmediata por etiquetas `77501920XXXX` vinculadas en tiempo real a incidentes y RFC.
- **Gestión de Cambios (RFC / Comité CAB — `RF12`):** Flujo con plan de respaldo (*rollback*), ventanas nocturnas (23:00–04:00) y aprobación exclusiva de Jefatura TI (protegida por RBAC).
- **Tablero Ejecutivo de KPIs (`RF10`):** Monitoreo en tiempo real de SLA, FCR, CSAT, MTTR/MTTA, cobertura CMDB, problemas activos y 4 gráficos gerenciales.
- **Seguridad OWASP Nativa y Administración TI (`RF14`):** Contraseñas protegidas con `PBKDF2-SHA512` (250 000 iteraciones), tokens firmados `HMAC-SHA256`, 5 roles RBAC, configuración dinámica de políticas SLA y revocación inmediata de accesos (`≤ 4 horas`).

---

## Instalación y Puesta en Marcha Rápida

**Requisitos:** Node.js **v22.5 o superior** (validado en `Node.js v24.16.0 LTS` con `node:sqlite` nativo; no requiere compilar dependencias ni instalar motores externos).

```bash
# 1. Verificar versión de Node.js (>= 22.5)
node -v

# 2. Ingresar a la carpeta del sistema
cd electrodesk-itsm

# 3. Inicializar y poblar la base de datos SQLite limpia
npm run seed

# 4. Ejecutar la suite automatizada de 30 pruebas (esperado: 30/30 PASS)
npm test

# 5. Iniciar el servidor web
npm start
```

Abrir en el navegador: **`http://localhost:3000`**

> **Nota si el puerto 3000 está ocupado:**
> - PowerShell: `$env:PORT=3100; npm start`
> - Bash / Linux / macOS: `PORT=3100 npm start`

---

## Cuentas Precargadas de Demostración (RBAC)

Todas las cuentas piloto comparten la contraseña **`Password123!`** (además, la interfaz incluye un selector rápido de rol respaldado por tokens firmados reales `POST /api/auth/demo-switch`).

| Usuario | Nombre Completo | Rol RBAC | Sede / Especialidad |
|---|---|---|---|
| `admin.ti` | Ing. Carlos Mendoza Poma | Administrador TI / CAB | Sede Central Ica / Jefatura TI |
| `valeria.n1` | Valeria Ríos Cárdenas | Service Desk (N1) | Sede Central Ica / Service Desk |
| `jorge.n2redes` | Jorge Peña Salazar | Especialista N2 | Sede Central Ica / Redes |
| `miguel.n2fallas` | Miguel Huamán Quispe | Especialista N2 | Sede Central Ica / Fallas AT/BT |
| `elena.n2seg` | Elena Soto Armas | Especialista N2 | Sede Central Ica / Seguridad |
| `soporte.n3sap` | Soporte Consultoría Comercial N3 | Proveedor Externo N3 | Remoto / Lima |
| `cuadrilla.pisco` | José Ramos (Cuadrilla TCT Pisco) | Usuario Final / TCT | Pisco |
| `cuadrilla.palpa` | Raúl Alarcón (Cuadrilla TCT Palpa) | Usuario Final / TCT | Palpa (`+24h` remoto) |
| `maria.comercial` | María Gómez (Caja y Cobranza) | Usuario Final | Chincha / Comercial |
| `patricia.contable` | Patricia Flores (Finanzas) | Usuario Final | Sede Central Ica / Finanzas |

---

## Verificación y Calidad

- **Pruebas automatizadas (`npm test`):** `30 / 30 PASS` (`100.0 %`) cubriendo persistencia ACID, criptografía OWASP, calendario hábil +24 h, middlewares RBAC, bloqueo `RF08`, pausa SLA, RCA, Bot N0, CMDB y aprobaciones CAB.
- **Verificación visual y consola Chrome:** `0` errores JavaScript en las 7 vistas, 14 modales y 5 roles (en 6 anchos de pantalla: `1920` a `390` px).
- **Ficha de Validación Técnica Piloto:** `4.76 / 5.0` sobre los 5 criterios de evaluación frente al diagnóstico real de Electro Dunas S.A.A.
