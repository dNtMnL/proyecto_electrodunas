/**
 * @file SlaEngineService.js
 * @description Motor integral de Acuerdos de Nivel de Servicio (SLA) para ElectroDesk ITSM.
 *              Implementa:
 *              1. Cómputo de plazos con calendario laboral hábil (L-V 08:00–18:00) y feriados peruanos.
 *              2. Buffer geográfico de contingencia (+24 h hábiles) para zonas alejadas (Nazca, Palpa, Huancavelica, Ayacucho).
 *              3. Congelamiento y reanudación precisa del cronómetro en estados de espera autorizados.
 *              4. Semáforo de SLA normalizado según Guía ITIL 4:
 *                 - Verde (Dentro del SLA): consumo < 80 %
 *                 - Ámbar (Próximo a vencer): consumo 80 %–100 % o ≤ 120 min restantes
 *                 - Rojo (SLA incumplido): consumo > 100 %
 *                 - Pausado (SLA Pausado): En Espera de Materiales / En Espera de Usuario
 * @module services/SlaEngineService
 */

'use strict';

const db = require('../config/database');
const calendar = require('../config/business-calendar');

function formatLocalDatetime(date) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

class SlaEngineService {
  static getSlaRule(prioridad, tipoTicket = 'INCIDENTE') {
    const tipo = (tipoTicket || 'INCIDENTE').toUpperCase();
    const prio = (prioridad || 'P3').toUpperCase();

    const rule = db.queryOne(
      `SELECT tiempo_respuesta_horas, tiempo_resolucion_horas, buffer_zona_alejada_horas
       FROM configuracion_sla
       WHERE prioridad = ? AND tipo_ticket = ?
       LIMIT 1;`,
      [prio, tipo]
    );

    if (rule) return rule;

    const defaults = {
      P1: { tiempo_respuesta_horas: 0.5, tiempo_resolucion_horas: 4,  buffer_zona_alejada_horas: 24 },
      P2: { tiempo_respuesta_horas: 1.0, tiempo_resolucion_horas: 16, buffer_zona_alejada_horas: 24 },
      P3: { tiempo_respuesta_horas: 4.0, tiempo_resolucion_horas: 16, buffer_zona_alejada_horas: 24 },
      P4: { tiempo_respuesta_horas: 24.0, tiempo_resolucion_horas: 24, buffer_zona_alejada_horas: 24 },
    };

    return defaults[prio] || defaults.P3;
  }

  static isRemoteZone(sede) {
    if (!sede) return false;
    const s = sede.toLowerCase();
    const remoteZones = calendar.getRemoteZones();
    return remoteZones.some((rz) => s.includes(rz));
  }

  static calculateInitialDeadlines({
    prioridad,
    tipoTicket = 'INCIDENTE',
    sedeIncidente = '',
    startDate = new Date(),
  }) {
    const rule = this.getSlaRule(prioridad, tipoTicket);
    const from = new Date(startDate);

    const fechaLimiteRespuesta = calendar.addBusinessHours(
      from,
      rule.tiempo_respuesta_horas
    );

    let fechaLimiteResolucion = calendar.addBusinessHours(
      from,
      rule.tiempo_resolucion_horas
    );

    const esZonaAlejada = this.isRemoteZone(sedeIncidente);
    if (esZonaAlejada) {
      fechaLimiteResolucion = calendar.addBusinessHours(
        fechaLimiteResolucion,
        rule.buffer_zona_alejada_horas || 24
      );
    }

    return {
      fechaLimiteRespuesta: formatLocalDatetime(fechaLimiteRespuesta),
      fechaLimiteResolucion: formatLocalDatetime(fechaLimiteResolucion),
      esZonaAlejada: esZonaAlejada ? 1 : 0,
      tiempoRespuestaHoras: rule.tiempo_respuesta_horas,
      tiempoResolucionHoras: rule.tiempo_resolucion_horas,
    };
  }

  static isPauseState(estado) {
    const s = (estado || '').trim().toLowerCase();
    return s === 'en espera de materiales' || s === 'en espera de usuario';
  }

  static handleStateTransitionSla(ticket, nuevoEstado) {
    const actualPausado = Boolean(ticket.sla_pausado);
    const entraEnPausa = this.isPauseState(nuevoEstado);
    const ahora = new Date();
    const ahoraStr = formatLocalDatetime(ahora);

    const updates = {};

    if (entraEnPausa && !actualPausado) {
      updates.sla_pausado = 1;
      updates.fecha_inicio_pausa = ahoraStr;
    } else if (!entraEnPausa && actualPausado) {
      updates.sla_pausado = 0;
      let segundosTranscurridosPausa = 0;

      if (ticket.fecha_inicio_pausa) {
        const inicioPausa = new Date(ticket.fecha_inicio_pausa);
        if (!isNaN(inicioPausa.getTime()) && ahora > inicioPausa) {
          segundosTranscurridosPausa = Math.floor((ahora.getTime() - inicioPausa.getTime()) / 1000);
        }
      }

      updates.segundos_pausados = (ticket.segundos_pausados || 0) + segundosTranscurridosPausa;
      updates.fecha_inicio_pausa = null;
    }

    if (
      !ticket.fecha_primera_respuesta &&
      (nuevoEstado === 'En Proceso' || nuevoEstado === 'Asignado' || nuevoEstado === 'Resuelto')
    ) {
      updates.fecha_primera_respuesta = ahoraStr;
    }

    if (nuevoEstado === 'Resuelto' && !ticket.fecha_resolucion) {
      updates.fecha_resolucion = ahoraStr;
    }

    if (nuevoEstado === 'Cerrado' && !ticket.fecha_cierre) {
      updates.fecha_cierre = ahoraStr;
      if (!ticket.fecha_resolucion) {
        updates.fecha_resolucion = ahoraStr;
      }
    }

    return updates;
  }

  static evaluateTicketSla(ticket) {
    if (!ticket || !ticket.fecha_limite_resolucion) {
      return {
        status: 'UNKNOWN',
        semaforo: 'gray',
        label: 'Sin SLA asignado',
        porcentajeConsumido: 0,
      };
    }

    const ahora = new Date();
    const fechaCreacion = ticket.created_at ? new Date(ticket.created_at) : ahora;
    const fechaLimite = new Date(ticket.fecha_limite_resolucion);
    let segundosPausados = ticket.segundos_pausados || 0;

    if (ticket.sla_pausado && ticket.fecha_inicio_pausa) {
      const inicioPausa = new Date(ticket.fecha_inicio_pausa);
      if (!isNaN(inicioPausa.getTime()) && ahora > inicioPausa) {
        segundosPausados += Math.floor((ahora.getTime() - inicioPausa.getTime()) / 1000);
      }
    }

    const fechaLimiteAjustada = new Date(fechaLimite.getTime() + segundosPausados * 1000);
    const totalVentanaMs = Math.max(60000, fechaLimite.getTime() - fechaCreacion.getTime());

    if (ticket.estado === 'Resuelto' || ticket.estado === 'Cerrado') {
      const fechaCorte = new Date(ticket.fecha_resolucion || ticket.fecha_cierre || ahora);
      const aTiempo = fechaCorte <= fechaLimiteAjustada;
      const consumidoMs = Math.max(0, fechaCorte.getTime() - fechaCreacion.getTime() - segundosPausados * 1000);
      const pct = Math.min(100, Math.round((consumidoMs / totalVentanaMs) * 100));
      return {
        isFinal: true,
        cumplido: aTiempo,
        semaforo: aTiempo ? 'green' : 'red',
        estadoSla: aTiempo ? 'Dentro del SLA' : 'SLA incumplido',
        label: aTiempo ? 'SLA Cumplido' : 'SLA incumplido',
        porcentajeConsumido: aTiempo ? pct : 100,
        fechaLimiteAjustada: fechaLimiteAjustada.toISOString(),
      };
    }

    if (ticket.estado === 'Cancelado') {
      return {
        isFinal: true,
        semaforo: 'gray',
        estadoSla: 'Cancelado',
        label: 'Cancelado (SLA omitido)',
        porcentajeConsumido: 0,
      };
    }

    const consumidoMs = Math.max(0, ahora.getTime() - fechaCreacion.getTime() - segundosPausados * 1000);
    const porcentajeConsumido = Math.max(0, Math.round((consumidoMs / totalVentanaMs) * 100));

    if (ticket.sla_pausado) {
      return {
        isFinal: false,
        pausado: true,
        semaforo: 'yellow',
        estadoSla: 'SLA Pausado',
        label: `SLA Pausado (${ticket.estado})`,
        porcentajeConsumido: Math.min(99, porcentajeConsumido),
        segundosPausados,
        fechaLimiteAjustada: fechaLimiteAjustada.toISOString(),
      };
    }

    const diferenciaMs = fechaLimiteAjustada.getTime() - ahora.getTime();
    const vencido = diferenciaMs < 0;
    const minutosRestantes = Math.floor(diferenciaMs / 60000);

    let semaforo = 'green';
    let estadoSla = 'Dentro del SLA';
    let label = `Dentro del SLA (${Math.min(79, porcentajeConsumido)}%)`;

    if (vencido) {
      semaforo = 'red';
      estadoSla = 'SLA incumplido';
      const hrs = Math.floor(Math.abs(minutosRestantes) / 60);
      const mins = Math.abs(minutosRestantes) % 60;
      label = hrs > 0
        ? `SLA incumplido (+${hrs}h ${mins}m)`
        : `SLA incumplido (+${mins} min)`;
    } else if (porcentajeConsumido >= 80 || minutosRestantes <= 120) {
      semaforo = 'orange';
      estadoSla = 'Próximo a vencer';
      const hrs = Math.floor(minutosRestantes / 60);
      const mins = minutosRestantes % 60;
      label = hrs > 0
        ? `Próximo a vencer (${hrs}h ${mins}m)`
        : `Próximo a vencer (${mins} min)`;
    }

    return {
      isFinal: false,
      pausado: false,
      vencido,
      minutosRestantes,
      porcentajeConsumido: vencido ? Math.max(101, porcentajeConsumido) : Math.min(100, porcentajeConsumido),
      semaforo,
      estadoSla,
      label,
      fechaLimiteAjustada: fechaLimiteAjustada.toISOString(),
    };
  }
}

module.exports = SlaEngineService;
