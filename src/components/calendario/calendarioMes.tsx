
"use client";

import { useMemo } from "react";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";

import type { EventContentArg } from "@fullcalendar/core";

import type {
  BloqueoCalendario,
  ReservaCalendario,
} from "./calendario.types";

import { crearEventosCalendario } from "./calendarioEventos";

import { getFechaKey } from "@/lib/calendario/utils";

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
  const reservasDelMes = useMemo(() => {
    return reservas.filter((reserva) => {
      const fechaReserva = getFechaKey(reserva.fecha);

      return (
        fechaReserva.slice(0, 7) ===
        `${fecha.getFullYear()}-${String(
          fecha.getMonth() + 1
        ).padStart(2, "0")}`
      );
    });
  }, [reservas, fecha]);

  const bloqueosDelMes = useMemo(() => {
    return bloqueos.filter((bloqueo) => {
      const fechaBloqueo = getFechaKey(bloqueo.fecha);

      return (
        fechaBloqueo.slice(0, 7) ===
        `${fecha.getFullYear()}-${String(
          fecha.getMonth() + 1
        ).padStart(2, "0")}`
      );
    });
  }, [bloqueos, fecha]);

  const eventos = useMemo(() => {
    return crearEventosCalendario(
      reservasDelMes,
      bloqueosDelMes
    );
  }, [reservasDelMes, bloqueosDelMes]);

  const nombreMes = fecha.toLocaleDateString("es-MX", {
    month: "long",
  });

  const renderIndicador = (arg: EventContentArg) => {
    const tipo = arg.event.extendedProps?.tipo;

    const esBloqueo = Boolean(
      arg.event.extendedProps?.bloqueo
    );

    const finalizada = Boolean(
      arg.event.extendedProps?.finalizada
    );

    let claseIndicador =
      "h-1.5 w-1.5 rounded-full bg-emerald-600";

    if (finalizada) {
      claseIndicador =
        "h-1.5 w-1.5 rounded-full bg-gray-400";
    } else if (esBloqueo) {
      claseIndicador =
        "h-1.5 w-1.5 rounded-full bg-red-500";
    } else if (tipo === "SALON") {
      claseIndicador =
        "h-1.5 w-1.5 rounded-full bg-blue-600";
    } else if (tipo === "PALAPA") {
      claseIndicador =
        "h-1.5 w-1.5 rounded-full bg-emerald-600";
    }

    return (
      <span
        className={`${claseIndicador} mx-auto block`}
        aria-label={arg.event.title}
      />
    );
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3">
        <h3 className="text-base font-bold capitalize text-gray-800">
          {nombreMes}
        </h3>

        <button
          type="button"
          onClick={onClick}
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
        >
          Ver mes
        </button>
      </div>

      <div className="calendario-mini p-2">
        <FullCalendar
          plugins={[dayGridPlugin]}
          initialView="dayGridMonth"
          initialDate={fecha}
          locale="es"
          firstDay={1}
          height={190}
          fixedWeekCount={true}
          showNonCurrentDates={false}
          headerToolbar={false}
          dayMaxEvents={false}
          events={eventos}
          eventDisplay="block"
          eventContent={renderIndicador}
          dayHeaderFormat={{
            weekday: "narrow",
          }}
        />
      </div>
    </article>
  );
}
