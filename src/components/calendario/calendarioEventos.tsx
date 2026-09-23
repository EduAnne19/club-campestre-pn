import type {
  BloqueoCalendario,
  EventoCalendario,
  ReservaCalendario,
} from "./calendario.types";

import {
  formatLugar,
  getFechaKey,
  getOcupacionPalapa,
} from "@/lib/calendario/utils";

/**
 * Convierte las reservas y bloqueos del sistema
 * en eventos compatibles con FullCalendar.
 */
export function crearEventosCalendario(
  reservas: ReservaCalendario[],
  bloqueos: BloqueoCalendario[] = []
): EventoCalendario[] {
  const eventosReservas: EventoCalendario[] =
    reservas.map((reserva) => {
      const fecha = getFechaKey(
        reserva.fecha
      );

      const esPalapa =
        reserva.tipo === "PALAPA";

      const ocupados = esPalapa
        ? getOcupacionPalapa(
            fecha,
            reservas
          )
        : undefined;

      let backgroundColor = "#2563eb";
      let borderColor = "#1d4ed8";

      if (esPalapa) {
        backgroundColor = "#10b981";
        borderColor = "#059669";

        if (
          ocupados !== undefined &&
          ocupados >= 5
        ) {
          backgroundColor = "#047857";
          borderColor = "#065f46";
        }
      }

      const nombreSocio =
        reserva.user?.name ?? "Socio";

      const accionNumber =
        reserva.user?.accionNumber;

      const socioTexto = accionNumber
        ? `${nombreSocio} · Acción ${accionNumber}`
        : nombreSocio;

      return {
        id: `reserva-${reserva.id}`,

        title: `${formatLugar(
          reserva.lugar
        )} · ${socioTexto}`,

        start: fecha,

        allDay: true,

        backgroundColor,

        borderColor,

        textColor: "#ffffff",

        extendedProps: {
          reserva,
          tipo: reserva.tipo,
          ocupados,
          limite: esPalapa
            ? 5
            : undefined,
        },
      };
    });

  const eventosBloqueos: EventoCalendario[] =
    bloqueos
      .filter(
        (bloqueo) =>
          bloqueo.activo !== false
      )
      .map((bloqueo) => {
        const fecha = getFechaKey(
          bloqueo.fecha
        );

        const nombreArea =
          bloqueo.area === "SALON"
            ? "Salón"
            : "Palapa";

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
    ...eventosReservas,
    ...eventosBloqueos,
  ];
}