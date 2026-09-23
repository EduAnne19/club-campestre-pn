"use client";

import { useState } from "react";
import type {
  BloqueoCalendario,
  DisponibilidadCalendario,
  ReservaCalendario,
  TipoReserva,
} from "./calendario.types";

import {
  formatFechaLarga,
  formatHorario,
  formatLugar,
} from "@/lib/calendario/utils";

type CalendarioModalProps = {
  abierto: boolean;

  fecha?: string;

  reserva?: ReservaCalendario | null;

  bloqueo?: BloqueoCalendario | null;

  esAdmin?: boolean;

  disponibilidad?: DisponibilidadCalendario | null;

  tipo?: TipoReserva;

  onTipoChange?: (
    tipo: TipoReserva
  ) => void;

  onCerrar: () => void;

  onEditarReserva?: (
    reserva: ReservaCalendario
  ) => void;

  onEliminarReserva?: (
    reserva: ReservaCalendario
  ) => void;

  onCrearReserva?: (
    fecha: string,
    tipo: TipoReserva
  ) => void;

  onBloquear?: (
    fecha: string
  ) => void;

  onDesbloquear?: (
    bloqueo: BloqueoCalendario
  ) => void;
};

export default function CalendarioModal({
  abierto,
  fecha,
  reserva,
  bloqueo,
  esAdmin = false,
  disponibilidad,
  tipo = "PALAPA",
  onTipoChange,
  onCerrar,
  onEditarReserva,
  onEliminarReserva,
  onCrearReserva,
  onBloquear,
  onDesbloquear,
}: CalendarioModalProps) {
  const [
    confirmarEliminar,
    setConfirmarEliminar,
  ] = useState(false);


  if (!abierto || !fecha) {
    return null;
  }

  /*
   * Un bloqueo solamente afecta al área
   * que corresponde al tipo seleccionado.
   *
   * Esto evita mostrar "Área bloqueada"
   * cuando, por ejemplo, están bloqueadas
   * las palapas pero estamos consultando
   * los salones.
   */
  const bloqueoCorrespondeAlTipo =
    bloqueo?.activo !== false &&
    bloqueo?.area === tipo;

  const estaDisponible =
    bloqueoCorrespondeAlTipo
      ? false
      : disponibilidad?.disponible ?? true;

  const ocupados =
    disponibilidad?.ocupados ?? 0;

  const restantes =
    disponibilidad?.restantes ?? 0;

  const limite =
    disponibilidad?.limite ?? 0;

  const porcentaje =
    limite > 0
      ? Math.min(
          100,
          (ocupados / limite) * 100
        )
      : 0;

  function handleEliminar() {
    if (
      !reserva ||
      !onEliminarReserva
    ) {
      return;
    }

    if (!confirmarEliminar) {
      setConfirmarEliminar(true);
      return;
    }

    onEliminarReserva(reserva);
    setConfirmarEliminar(false);
  }

function handleCrearReserva() {
  if (!fecha || !onCrearReserva) {
    return;
  }

  setConfirmarEliminar(false);

  onCrearReserva(
    fecha,
    tipo
  );
}

function handleEditarReserva() {
  if (
    !reserva ||
    !onEditarReserva
  ) {
    return;
  }

  setConfirmarEliminar(false);
  onEditarReserva(reserva);
}

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          onCerrar();
        }
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* HEADER */}

        <div className="flex items-start justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">
              {formatFechaLarga(
                fecha
              )}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Información del día y
              disponibilidad
            </p>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>

        {/* CONTENIDO */}

        <div className="max-h-[75vh] overflow-y-auto p-5">
          {/* SELECTOR DE TIPO */}

          <div className="mb-5">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Área
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  onTipoChange?.(
                    "PALAPA"
                  )
                }
                className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  tipo === "PALAPA"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                    : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                Palapas
              </button>

              <button
                type="button"
                onClick={() =>
                  onTipoChange?.(
                    "SALON"
                  )
                }
                className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  tipo === "SALON"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                Salones
              </button>
            </div>
          </div>

          {/* BLOQUEO */}

          {bloqueoCorrespondeAlTipo && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                  !
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-red-800">
                    Área bloqueada
                  </h3>

                  <p className="mt-1 text-sm text-red-700">
                    {bloqueo?.motivo ||
                      "Esta área no está disponible para reservas."}
                  </p>

                  {esAdmin &&
                    bloqueo &&
                    onDesbloquear && (
                      <button
                        type="button"
                        onClick={() =>
                          onDesbloquear(
                            bloqueo
                          )
                        }
                        className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                      >
                        Desbloquear área
                      </button>
                    )}
                </div>
              </div>
            </div>
          )}

          {/* DISPONIBILIDAD */}

          {disponibilidad && (
            <div className="mb-5 rounded-xl border border-gray-200 bg-gray-50 p-4">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-800">
                    Disponibilidad
                  </h3>

                  <p className="text-sm text-gray-500">
                    {tipo === "PALAPA"
                      ? "Capacidad compartida de palapas"
                      : "Disponibilidad de salones"}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    bloqueoCorrespondeAlTipo
                      ? "bg-red-100 text-red-700"
                      : estaDisponible
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                  }`}
                >
                  {bloqueoCorrespondeAlTipo
                    ? "Bloqueado"
                    : estaDisponible
                      ? "Disponible"
                      : "Ocupado"}
                </span>
              </div>

              {tipo === "PALAPA" &&
                limite > 0 && (
                  <>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="text-gray-600">
                        Ocupación
                      </span>

                      <span className="font-semibold text-gray-800">
                        {ocupados} /{" "}
                        {limite}
                      </span>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                      <div
                        className={`h-full rounded-full transition-all ${
                          ocupados >=
                          limite
                            ? "bg-red-600"
                            : ocupados >=
                                limite -
                                  1
                              ? "bg-yellow-500"
                              : "bg-emerald-500"
                        }`}
                        style={{
                          width: `${porcentaje}%`,
                        }}
                      />
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div className="rounded-lg bg-white p-3 text-center">
                        <div className="text-2xl font-bold text-gray-800">
                          {ocupados}
                        </div>

                        <div className="text-xs text-gray-500">
                          Ocupados
                        </div>
                      </div>

                      <div className="rounded-lg bg-white p-3 text-center">
                        <div className="text-2xl font-bold text-gray-800">
                          {restantes}
                        </div>

                        <div className="text-xs text-gray-500">
                          Disponibles
                        </div>
                      </div>
                    </div>
                  </>
                )}

              {tipo === "SALON" && (
                <div className="rounded-lg bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">
                      Estado
                    </span>

                    <span
                      className={`font-semibold ${
                        estaDisponible
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {estaDisponible
                        ? "Disponible"
                        : "Ocupado"}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* RESERVA */}

          {reserva && (
            <div className="mb-5 rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-4 py-3">
                <h3 className="font-semibold text-gray-800">
                  Reserva
                </h3>
              </div>

              <div className="grid gap-4 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Socio
                  </p>

                  <p className="mt-1 font-medium text-gray-800">
                    {reserva.user?.name ||
                      "Socio no disponible"}
                  </p>
                </div>

                {reserva.user
                  ?.accionNumber && (
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                      Acción
                    </p>

                    <p className="mt-1 font-medium text-gray-800">
                      {
                        reserva.user
                          .accionNumber
                      }
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Lugar
                  </p>

                  <p className="mt-1 font-medium text-gray-800">
                    {formatLugar(
                      reserva.lugar
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Horario
                  </p>

                  <p className="mt-1 font-medium text-gray-800">
                    {formatHorario(
                      reserva.horario
                    )}
                  </p>
                </div>
              </div>

              {esAdmin && (
                <div className="flex flex-wrap gap-2 border-t border-gray-200 bg-gray-50 px-4 py-3">
                  {onEditarReserva && (
                    <button
                      type="button"
                      onClick={
                        handleEditarReserva
                      }
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                    >
                      Editar
                    </button>
                  )}

                  {onEliminarReserva && (
                    <button
                      type="button"
                      onClick={
                        handleEliminar
                      }
                      className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                        confirmarEliminar
                          ? "bg-red-700 text-white hover:bg-red-800"
                          : "border border-red-300 bg-white text-red-600 hover:bg-red-50"
                      }`}
                    >
                      {confirmarEliminar
                        ? "Confirmar eliminación"
                        : "Eliminar"}
                    </button>
                  )}

                  {confirmarEliminar && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmarEliminar(
                          false
                        )
                      }
                      className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SIN RESERVA */}

          {!reserva && (
            <div className="mb-5 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-5 text-center">
              <p className="font-medium text-gray-700">
                No hay una reserva seleccionada
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Puedes consultar la
                disponibilidad o crear
                una nueva reserva.
              </p>
            </div>
          )}

          {/* ACCIONES ADMIN */}

          {esAdmin && (
            <div className="space-y-3">
              {/* CREAR RESERVA */}

              {!bloqueoCorrespondeAlTipo &&
                !reserva &&
                onCrearReserva && (
                  <button
                    type="button"
                    onClick={
                      handleCrearReserva
                    }
                    disabled={
                      !estaDisponible
                    }
                    className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    {estaDisponible
                      ? "Crear reserva"
                      : "No hay disponibilidad"}
                  </button>
                )}

              {/* BLOQUEAR */}

              {!bloqueoCorrespondeAlTipo &&
                onBloquear && (
                  <button
                    type="button"
                    onClick={() =>
                      onBloquear(
                        fecha
                      )
                    }
                    className="w-full rounded-xl border border-red-300 bg-white px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    Bloquear{" "}
                    {tipo === "PALAPA"
                      ? "palapas"
                      : "salones"}{" "}
                    este día
                  </button>
                )}
            </div>
          )}
        </div>

        {/* FOOTER */}

        <div className="border-t border-gray-200 bg-gray-50 px-5 py-4">
          <button
            type="button"
            onClick={onCerrar}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}