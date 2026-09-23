"use client";

import { useMemo } from "react";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";

import type {
  BloqueoCalendario,
  ReservaCalendario,
} from "./calendario.types";

import { crearEventosCalendario } from "./calendarioEventos";

type CalendarioMesProps = {
  fecha: Date;
  reservas: ReservaCalendario[];
  bloqueos?: BloqueoCalendario[];
  onClick: () => void;
};

export default function CalendarioMes({
  fecha,
  reservas,
  bloqueos = [],
  onClick,
}: CalendarioMesProps) {
  /*
   * Generamos únicamente los eventos
   * correspondientes a este mes.
   */

  const eventos = useMemo(() => {
    const año = fecha.getFullYear();
    const mes = fecha.getMonth();

    const reservasDelMes = reservas.filter(
      (reserva) => {
        const fechaReserva =
          new Date(reserva.fecha);

        return (
          fechaReserva.getFullYear() === año &&
          fechaReserva.getMonth() === mes
        );
      }
    );

    const bloqueosDelMes = bloqueos.filter(
      (bloqueo) => {
        const fechaBloqueo =
          new Date(bloqueo.fecha);

        return (
          fechaBloqueo.getFullYear() === año &&
          fechaBloqueo.getMonth() === mes
        );
      }
    );

    return crearEventosCalendario(
      reservasDelMes,
      bloqueosDelMes
    );
  }, [fecha, reservas, bloqueos]);

  const nombreMes =
    fecha.toLocaleDateString(
      "es-MX",
      {
        month: "long",
        year: "numeric",
      }
    );

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full overflow-hidden rounded-2xl border border-gray-200 bg-white p-3 text-left shadow-sm transition duration-200 hover:border-emerald-300 hover:shadow-md"
    >
      {/* ENCABEZADO DEL MES */}

      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="truncate text-sm font-semibold capitalize text-gray-800 sm:text-base">
          {nombreMes}
        </h3>

        <span className="shrink-0 text-[11px] font-medium text-gray-400 transition group-hover:text-emerald-600">
          Ver mes
        </span>
      </div>

      {/* MINI CALENDARIO */}

      <div
        className="pointer-events-none overflow-hidden rounded-lg border border-gray-100 bg-gray-50/50 px-1 py-1 [&_.fc]:text-[10px] [&_.fc-theme-standard_td]:border-gray-100 [&_.fc-theme-standard_th]:border-gray-100 [&_.fc-col-header-cell]:bg-gray-50 [&_.fc-col-header-cell-cushion]:block [&_.fc-col-header-cell-cushion]:py-1 [&_.fc-col-header-cell-cushion]:text-center [&_.fc-col-header-cell-cushion]:text-[10px] [&_.fc-col-header-cell-cushion]:font-semibold [&_.fc-col-header-cell-cushion]:uppercase [&_.fc-col-header-cell-cushion]:text-gray-400 [&_.fc-daygrid-day-frame]:min-h-0 [&_.fc-daygrid-day-frame]:aspect-square [&_.fc-daygrid-day-top]:flex [&_.fc-daygrid-day-top]:justify-end [&_.fc-daygrid-day-number]:px-1 [&_.fc-daygrid-day-number]:py-1 [&_.fc-daygrid-day-number]:text-[9px] [&_.fc-daygrid-day-number]:font-medium [&_.fc-daygrid-event]:mx-0.5 [&_.fc-daygrid-event]:overflow-hidden [&_.fc-daygrid-event]:rounded [&_.fc-daygrid-event]:text-[8px] [&_.fc-daygrid-event]:leading-tight [&_.fc-event-title]:truncate"
        onClick={(event) => {
          event.preventDefault();
        }}
      >
        <FullCalendar
          plugins={[dayGridPlugin]}
          initialView="dayGridMonth"
          initialDate={fecha}
          locale="es"
          firstDay={1}
          height="auto"
          fixedWeekCount={false}
          showNonCurrentDates={false}
          dayMaxEvents={1}
          events={eventos}
          headerToolbar={false}
          eventDisplay="block"
          dayHeaderFormat={{
            weekday: "narrow",
          }}
        />
      </div>
    </button>
  );
}