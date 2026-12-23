
import type {
  BloqueoCalendario,
  EventoCalendario,
  ReservaCalendario,
} from "./calendario.types";

import {
  getFechaKey,
  getOcupacionPalapa,
} from "@/lib/calendario/utils";

function reservaFinalizada(reserva: ReservaCalendario): boolean {
  const fecha = getFechaKey(reserva.fecha);
  const [año, mes, dia] = fecha.split("-").map(Number);

  let horaFin = 0;
  let diaFin = 0;

  switch (reserva.horario) {
    case "OCHO_UNA":
      horaFin = 1;
      diaFin = 1;
      break;
    case "NUEVE_DOS":
      horaFin = 2;
      diaFin = 1;
      break;
    case "CUATRO_NUEVE":
      horaFin = 21;
      break;
    case "CINCO_DIEZ":
      horaFin = 22;
      break;
    default:
      return false;
  }

  const fechaFin = new Date(
    año,
    mes - 1,
    dia + diaFin,
    horaFin,
    0,
    0
  );

  return new Date() >= fechaFin;
}

export function crearEventosCalendario(
  reservas: ReservaCalendario[],
  bloqueos: BloqueoCalendario[] = [],
  esAdmin = true,
): EventoCalendario[] {
  const reservasPalapa = reservas.filter(
    (reserva) => reserva.lugar === "PALAPA"
  );

  const reservasSalones = reservas.filter(
    (reserva) =>
      reserva.lugar === "SALON_PRESIDENTE" ||
      reserva.lugar === "SALON_PIÑATA"
  );

  const gruposPalapa = new Map<string, ReservaCalendario[]>();
  const gruposSalones = new Map<string, ReservaCalendario[]>();

  reservasPalapa.forEach((reserva) => {
    const fecha = getFechaKey(reserva.fecha);
    const grupo = gruposPalapa.get(fecha) ?? [];
    grupo.push(reserva);
    gruposPalapa.set(fecha, grupo);
  });

  reservasSalones.forEach((reserva) => {
    const fecha = getFechaKey(reserva.fecha);
    const grupo = gruposSalones.get(fecha) ?? [];
    grupo.push(reserva);
    gruposSalones.set(fecha, grupo);
  });

  const eventosPalapa: EventoCalendario[] = [];

  gruposPalapa.forEach((reservasDelDia, fecha) => {
    const ocupados = getOcupacionPalapa(fecha, reservasPalapa);

    const finalizada = reservasDelDia.every(reservaFinalizada);
    const tieneReservaPropia = reservasDelDia.some(
      (reserva) => reserva.esPropia === true
    );

    eventosPalapa.push({
      id: `reserva-palapa-${fecha}`,
      title: finalizada
        ? `Finalizada · Palapa · ${reservasDelDia.length}`
        : `Palapa · ${reservasDelDia.length}`,
      start: fecha,
      allDay: true,
      backgroundColor: finalizada
        ? "#9ca3af"
        : !esAdmin && tieneReservaPropia
          ? "#047857"
          : ocupados >= 5
            ? "#047857"
            : "#10b981",
      borderColor: finalizada
        ? "#6b7280"
        : !esAdmin && tieneReservaPropia
          ? "#064e3b"
          : ocupados >= 5
            ? "#065f46"
            : "#059669",
      textColor: "#ffffff",
      extendedProps: {
        reserva: reservasDelDia[0],
        reservas: reservasDelDia,
        tipo: "PALAPA",
        ocupados,
        limite: 5,
        finalizada,
      },
    });
  });

  const eventosSalones: EventoCalendario[] = [];

  gruposSalones.forEach((reservasDelDia, fecha) => {
    const finalizada = reservasDelDia.every(reservaFinalizada);
    const tieneReservaPropia = reservasDelDia.some(
      (reserva) => reserva.esPropia === true
    );

    eventosSalones.push({
      id: `reserva-salones-${fecha}`,
      title: finalizada
        ? `Finalizada · Salón · ${reservasDelDia.length}`
        : `Salón · ${reservasDelDia.length}`,
      start: fecha,
      allDay: true,
      backgroundColor: finalizada
        ? "#9ca3af"
        : !esAdmin && tieneReservaPropia
          ? "#1e40af"
          : "#2563eb",
      borderColor: finalizada
        ? "#6b7280"
        : !esAdmin && tieneReservaPropia
          ? "#1e3a8a"
          : "#1d4ed8",
      textColor: "#ffffff",
      extendedProps: {
        reserva: reservasDelDia[0],
        reservas: reservasDelDia,
        tipo: "SALON",
        finalizada,
      },
    });
  });

  const eventosBloqueos: EventoCalendario[] = bloqueos
    .filter((bloqueo) => bloqueo.activo !== false)
    .map((bloqueo) => {
      const fecha = getFechaKey(bloqueo.fecha);
      const nombreArea =
        bloqueo.area === "SALON" ? "Salón" : "Palapa";

      const titulo = bloqueo.motivo
        ? `Bloqueado · ${nombreArea} · ${bloqueo.motivo}`
        : `Bloqueado · ${nombreArea}`;

      return {
        id: `bloqueo-${bloqueo.id}`,
        title: titulo,
        start: fecha,
        allDay: true,
        backgroundColor: "#dc2626",
        borderColor: "#b91c1c",
        textColor: "#ffffff",
        extendedProps: {
          bloqueo,
          tipo: bloqueo.area,
        },
      };
    });

  return [
    ...eventosPalapa,
    ...eventosSalones,
    ...eventosBloqueos,
  ];
}
