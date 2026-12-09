"use client";

import type { ChangeEvent } from "react";

export type FiltroCalendario =
  | "TODOS"
  | "SALON_PRESIDENTE"
  | "SALON_PIÑATA"
  | "PALAPA";

type CalendarioFiltrosProps = {
  tipo: FiltroCalendario;
  socio: string;
  onTipoChange: (
    tipo: FiltroCalendario
  ) => void;
  onSocioChange: (
    socio: string
  ) => void;
};

export default function CalendarioFiltros({
  tipo,
  socio,
  onTipoChange,
  onSocioChange,
}: CalendarioFiltrosProps) {
  const handleTipoChange = (
    event: ChangeEvent<HTMLSelectElement>
  ) => {
    onTipoChange(
      event.target.value as FiltroCalendario
    );
  };

  const handleSocioChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    onSocioChange(event.target.value);
  };

  const hayFiltros =
    socio.trim() !== "" ||
    tipo !== "TODOS";

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
        <div className="min-w-0 flex-1">
          <label
            htmlFor="calendario-socio"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500"
          >
            Buscar socio
          </label>

          <input
            id="calendario-socio"
            type="text"
            value={socio}
            onChange={handleSocioChange}
            placeholder="Nombre o número de acción"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="w-full lg:w-48">
          <label
            htmlFor="calendario-tipo"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500"
          >
            Lugar
          </label>

          <select
            id="calendario-tipo"
            value={tipo}
            onChange={handleTipoChange}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          >
            <option value="TODOS">
              Todos
            </option>

            <option value="SALON_PRESIDENTE">
              Presidente
            </option>

            <option value="SALON_PIÑATA">
              Piñata
            </option>

            <option value="PALAPA">
              Palapa
            </option>
          </select>
        </div>

        {hayFiltros && (
          <button
            type="button"
            onClick={() => {
              onSocioChange("");
              onTipoChange("TODOS");
            }}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:border-gray-400 hover:bg-gray-50 hover:text-gray-800"
          >
            Limpiar
          </button>
        )}
      </div>

      <div className="mt-3 border-t border-gray-100 pt-3">
        <p className="text-xs text-gray-400">
          Los filtros afectan las reservas
          mostradas en el calendario.
        </p>
      </div>
    </section>
  );
}