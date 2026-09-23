"use client";

import { useEffect, useState } from "react";

import Calendario from "@/components/calendario/calendario";

import type {
  BloqueoCalendario,
  ReservaCalendario,
} from "@/components/calendario/calendario.types";

export default function CalendarioPage() {
  const [reservas, setReservas] = useState<
    ReservaCalendario[]
  >([]);

  const [bloqueos, setBloqueos] = useState<
    BloqueoCalendario[]
  >([]);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    const cargarCalendario =
      async () => {
        try {
          setCargando(true);
          setError(null);

          const response =
            await fetch(
              "/api/admin/calendario"
            );

          if (!response.ok) {
            throw new Error(
              "No se pudo cargar el calendario."
            );
          }

          const data =
            await response.json();

          setReservas(
            data.reservas ?? []
          );

          setBloqueos(
            data.bloqueos ?? []
          );
        } catch (error) {
          console.error(
            "Error cargando calendario:",
            error
          );

          setError(
            "No se pudo cargar el calendario. Intenta nuevamente."
          );
        } finally {
          setCargando(false);
        }
      };

    cargarCalendario();
  }, []);

  if (cargando) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div
            className="
              mx-auto
              h-10
              w-10
              animate-spin
              rounded-full
              border-4
              border-gray-200
              border-t-emerald-600
            "
          />

          <p className="mt-4 text-sm text-gray-500">
            Cargando calendario...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <h2 className="text-lg font-semibold text-red-800">
          No se pudo cargar el calendario
        </h2>

        <p className="mt-2 text-sm text-red-600">
          {error}
        </p>

        <button
          type="button"
          onClick={() =>
            window.location.reload()
          }
          className="
            mt-4
            rounded-lg
            bg-red-600
            px-4
            py-2
            text-sm
            font-semibold
            text-white
            transition
            hover:bg-red-700
          "
        >
          Intentar nuevamente
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Calendario
        reservas={reservas}
        bloqueos={bloqueos}
        esAdmin={false}
      />
    </div>
  );
}