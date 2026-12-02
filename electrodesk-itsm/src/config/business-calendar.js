/**
 * @file business-calendar.js
 * @description Calculadora de horas hábiles para el motor de SLA de ElectroDesk.
 *
 *   Jornada laboral: Lunes–Viernes, 08:00–18:00 (hora local Perú, UTC-5).
 *   Días feriados:   Lista configurable (feriados nacionales peruanos).
 *   Buffer remoto:   +24 h hábiles para sedes Nazca, Palpa, Huancavelica.
 *
 * @module config/business-calendar
 */

'use strict';

// ─── Configuración de jornada ─────────────────────────────────────────────────
const WORK_START_HOUR = 8;   // 08:00
const WORK_END_HOUR   = 18;  // 18:00
const WORK_HOURS_PER_DAY = WORK_END_HOUR - WORK_START_HOUR; // 10 h

/** Días de la semana laborables (0=Dom, 1=Lun … 6=Sáb) */
const WORK_DAYS = new Set([1, 2, 3, 4, 5]); // Lunes a Viernes

/** Sedes remotas que reciben buffer de +24 h hábiles */
const REMOTE_ZONES = new Set(['nazca', 'palpa', 'huancavelica', 'ayacucho']);

/**
 * Feriados nacionales del Perú (formato "MM-DD").
 * Extender con feriados del año en curso según sea necesario.
 * [SUPUESTO DE DISEÑO: lista basada en feriados oficiales peruanos]
 */
const PERU_HOLIDAYS = new Set([
  '01-01', // Año Nuevo
  '04-17', // Jueves Santo (referencia; varía cada año)
  '04-18', // Viernes Santo
  '05-01', // Día del Trabajo
  '06-07', // Batalla de Arica
  '06-29', // San Pedro y San Pablo
  '07-28', // Fiestas Patrias
  '07-29', // Fiestas Patrias
  '08-30', // Santa Rosa de Lima
  '10-08', // Combate de Angamos
  '11-01', // Todos los Santos
  '12-08', // Inmaculada Concepción
  '12-25', // Navidad
]);

// ─── Helpers internos ─────────────────────────────────────────────────────────

/**
 * Devuelve true si la fecha dada es un día laboral (no feriado, no fin de semana).
 * @param {Date} date
 * @returns {boolean}
 */
function isWorkDay(date) {
  if (!WORK_DAYS.has(date.getDay())) return false;
  const key = String(date.getMonth() + 1).padStart(2, '0') +
              '-' +
              String(date.getDate()).padStart(2, '0');
  return !PERU_HOLIDAYS.has(key);
}

/**
 * Devuelve la hora decimal de la fecha (p.ej. 14:30 → 14.5).
 * @param {Date} date
 * @returns {number}
 */
function decimalHour(date) {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}

/**
 * Ajusta una fecha al inicio del siguiente bloque laboral si está fuera de jornada.
 * @param {Date} date
 * @returns {Date} - Misma fecha si ya está en jornada; siguiente apertura si no.
 */
function snapToWorkStart(date) {
  const d = new Date(date);
  const hour = decimalHour(d);

  // Dentro de la jornada
  if (isWorkDay(d) && hour >= WORK_START_HOUR && hour < WORK_END_HOUR) {
    return d;
  }

  // Fuera del horario del mismo día laboral → siguiente apertura
  if (isWorkDay(d) && hour < WORK_START_HOUR) {
    d.setHours(WORK_START_HOUR, 0, 0, 0);
    return d;
  }

  // Después del cierre o fin de semana/feriado → avanzar al siguiente día laboral
  d.setDate(d.getDate() + 1);
  d.setHours(WORK_START_HOUR, 0, 0, 0);
  while (!isWorkDay(d)) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}

// ─── API Pública ──────────────────────────────────────────────────────────────

/**
 * Suma `hours` horas hábiles a `fromDate` y devuelve la fecha límite de SLA.
 *
 * Algoritmo:
 *   1. Ajusta el punto de inicio al próximo bloque laboral si es necesario.
 *   2. Avanza día a día consumiendo horas dentro del bloque 08:00-18:00.
 *   3. Salta fines de semana y feriados.
 *
 * @param {Date|string|number} fromDate - Punto de inicio (creación del ticket)
 * @param {number} hours                - Horas hábiles de plazo SLA
 * @returns {Date}                       - Fecha/hora límite de resolución
 */
function addBusinessHours(fromDate, hours) {
  if (hours <= 0) throw new RangeError('hours debe ser un número positivo');

  let current = snapToWorkStart(new Date(fromDate));
  let remaining = hours;

  while (remaining > 0) {
    const endOfDay = new Date(current);
    endOfDay.setHours(WORK_END_HOUR, 0, 0, 0);

    // Horas disponibles en el bloque actual
    const availableToday =
      (endOfDay.getTime() - current.getTime()) / (1000 * 3600);

    if (remaining <= availableToday) {
      // La fecha límite cae dentro de hoy
      current = new Date(current.getTime() + remaining * 3600 * 1000);
      remaining = 0;
    } else {
      // Consumimos el resto del día y pasamos al siguiente día laboral
      remaining -= availableToday;
      current.setDate(current.getDate() + 1);
      current.setHours(WORK_START_HOUR, 0, 0, 0);
      while (!isWorkDay(current)) {
        current.setDate(current.getDate() + 1);
      }
    }
  }

  return current;
}

/**
 * Aplica el buffer de zona remota si la sede lo requiere.
 * Suma 24 horas hábiles adicionales a la fecha base dada.
 *
 * @param {Date}   baseDueDate      - Fecha límite SLA inicial
 * @param {string} sedeIncidente    - Nombre de la sede (case-insensitive)
 * @returns {Date}                   - Fecha límite ajustada (igual si no es remota)
 */
function addRemoteZoneBuffer(baseDueDate, sedeIncidente) {
  const sede = (sedeIncidente || '').toLowerCase().trim();
  if (!REMOTE_ZONES.has(sede)) return new Date(baseDueDate);
  return addBusinessHours(baseDueDate, 24);
}

/**
 * Calcula las horas hábiles netas transcurridas entre dos fechas,
 * descontando el tiempo en pausa (en segundos).
 *
 * Útil para mostrar en el dashboard cuánto tiempo real ha consumido el ticket.
 *
 * @param {Date|string|number} startDate     - Momento de creación / apertura
 * @param {Date|string|number} endDate       - Momento actual o de cierre
 * @param {number}             [pausedSeconds=0] - Segundos en estado pausado
 * @returns {number} - Horas hábiles netas (puede ser decimal)
 */
function calculateBusinessHoursElapsed(startDate, endDate, pausedSeconds = 0) {
  const start = new Date(startDate);
  const end   = new Date(endDate);

  if (end <= start) return 0;

  let elapsed = 0;
  let cursor  = snapToWorkStart(new Date(start));

  while (cursor < end) {
    if (!isWorkDay(cursor)) {
      // Saltar al siguiente día laboral
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(WORK_START_HOUR, 0, 0, 0);
      continue;
    }

    const dayStart = new Date(cursor);
    dayStart.setHours(WORK_START_HOUR, 0, 0, 0);

    const dayEnd = new Date(cursor);
    dayEnd.setHours(WORK_END_HOUR, 0, 0, 0);

    const periodStart = cursor < dayStart ? dayStart : cursor;
    const periodEnd   = end < dayEnd ? end : dayEnd;

    if (periodStart < periodEnd) {
      elapsed += (periodEnd.getTime() - periodStart.getTime()) / (1000 * 3600);
    }

    // Avanzar al siguiente día
    cursor.setDate(cursor.getDate() + 1);
    cursor.setHours(WORK_START_HOUR, 0, 0, 0);
  }

  // Descontar tiempo pausado (convertido a horas)
  const pausedHours = (pausedSeconds || 0) / 3600;
  return Math.max(0, elapsed - pausedHours);
}

/**
 * Verifica si un ticket ha superado su SLA.
 * @param {Date|string|number} dueDate - Fecha límite calculada
 * @param {number} [pausedSeconds=0]   - Segundos en pausa (para ajuste)
 * @returns {{ breached: boolean, minutesOver: number }}
 */
function checkSlaBreach(dueDate, pausedSeconds = 0) {
  const now         = new Date();
  const due         = new Date(dueDate);
  const pausedMs    = (pausedSeconds || 0) * 1000;
  const adjustedDue = new Date(due.getTime() + pausedMs);

  const breached    = now > adjustedDue;
  const minutesOver = breached
    ? Math.floor((now.getTime() - adjustedDue.getTime()) / 60000)
    : 0;

  return { breached, minutesOver };
}

/**
 * Expone la lista de zonas remotas para validación en otros módulos.
 * @returns {string[]}
 */
function getRemoteZones() {
  return [...REMOTE_ZONES];
}

module.exports = {
  addBusinessHours,
  addRemoteZoneBuffer,
  calculateBusinessHoursElapsed,
  checkSlaBreach,
  getRemoteZones,
  isWorkDay,
  WORK_START_HOUR,
  WORK_END_HOUR,
  WORK_HOURS_PER_DAY,
};
