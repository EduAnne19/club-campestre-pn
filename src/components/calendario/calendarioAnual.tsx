"use client";

import { useMemo } from "react";
import {
  addMonths,
  startOfYear,
} from "date-fns";

import CalendarioMes from "./calendarioMes";

import type {
  BloqueoCalendario,
  ReservaCalendario,
} from "./calendario.types";

type CalendarioAnualProps = {
  año?: number;
  reservas: ReservaCalendario[];
  bloqueos?: BloqueoCalendario[];
  onSeleccionarMes: (fecha: Date) => void;
  onCambiarAño?: (año: number) => void;
};

export default function CalendarioAnual({
  año = new Date().getFullYear(),
  reservas,
  bloqueos = [],
  onSeleccionarMes,
  onCambiarAño,
}: CalendarioAnualProps) {
  const añoActual = new Date().getFullYear();

  const añosDisponibles = useMemo(() => {
    const inicio = añoActual - 3;
    const fin = añoActual + 5;

    return Array.from(
      { length: fin - inicio + 1 },
      (_, index) => inicio + index
    );
  }, [añoActual]);

  const meses = useMemo(() => {
    const inicioAño = startOfYear(
      new Date(año, 0, 1)
    );

    return Array.from(
      { length: 12 },
      (_, index) =>
        addMonths(inicioAño, index)
    );
  }, [año]);

  function cambiarAño(
    nuevoAño: number
  ) {
    onCambiarAño?.(nuevoAño);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            Calendario anual
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Selecciona un mes para consultar
            sus reservas.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label
            htmlFor="calendario-año"
            className="text-sm font-medium text-gray-600"
          >
            Año
          </label>

          <select
            id="calendario-año"
            value={año}
            onChange={(event) =>
              cambiarAño(
                Number(event.target.value)
              )
            }
            className="
              rounded-lg
              border
              border-gray-300
              bg-white
              px-3
              py-2
              text-sm
              font-semibold
              text-gray-800
              shadow-sm
              outline-none
              transition
              focus:border-emerald-500
              focus:ring-2
              focus:ring-emerald-100
            "
          >
            {añosDisponibles.map(
              (añoDisponible) => (
                <option
                  key={añoDisponible}
                  value={añoDisponible}
                >
                  {añoDisponible}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      <div
        className="
          grid
          grid-cols-1
          gap-4
          sm:grid-cols-2
          lg:grid-cols-3
          xl:grid-cols-4
        "
      >
        {meses.map((mes) => (
          <CalendarioMes
            key={mes.toISOString()}
            fecha={mes}
            reservas={reservas}
            bloqueos={bloqueos}
            onClick={() =>
              onSeleccionarMes(mes)
            }
          />
        ))}
      </div>
    </div>
  );
}
