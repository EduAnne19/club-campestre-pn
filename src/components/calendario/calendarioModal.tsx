
"use client";

import { useState } from "react";

import type {
  BloqueoCalendario,
  DisponibilidadCalendario,
  LugarCalendario,
  ReservaCalendario,
  TipoReserva,
} from "./calendario.types";

import {
  formatFechaLarga,
  formatHorario,
  formatLugar,
  getFechaKey,
} from "@/lib/calendario/utils";


type CalendarioModalProps = {
  abierto: boolean;
  fecha?: string;
  tipo: TipoReserva;
  lugar: LugarCalendario;
  reserva?: ReservaCalendario | null;
  reservasDia?: ReservaCalendario[];
  bloqueo?: BloqueoCalendario | null;
  disponibilidad?: DisponibilidadCalendario | null;
  esAdmin?: boolean;

  onCerrar: () => void;
  onLugarChange: (lugar: LugarCalendario) => void;
  onCrearReserva?: (lugar?: LugarCalendario) => void;
  onEditarReserva?: (reserva: ReservaCalendario) => void;
  onEliminarReserva?: (reserva: ReservaCalendario) => void | Promise<void>;
  onBloquear?: () => void;
  onDesbloquear?: (bloqueo: BloqueoCalendario) => void;
};

function fechaPermiteAcciones(fecha?: string): boolean {
  if (!fecha) return false;

  const [year, month, day] = fecha
    .slice(0, 10)
    .split("-")
    .map(Number);

  if (!year || !month || !day) return false;

  const fechaSeleccionada = new Date(year, month - 1, day);
  const manana = new Date();

  manana.setHours(0, 0, 0, 0);
  manana.setDate(manana.getDate() + 1);

  return fechaSeleccionada >= manana;
}

function nombreLugar(lugar: LugarCalendario): string {
  switch (lugar) {
    case "PALAPA":
      return "Palapa";
    case "SALON_PRESIDENTE":
      return "Salón Presidente";
    case "SALON_PIÑATA":
      return "Salón Piñata";
    default:
      return lugar;
  }
}

function fechaEsPasada(fecha?: string): boolean {
  if (!fecha) return false;

  const [year, month, day] = fecha.slice(0, 10).split("-").map(Number);
  const seleccionada = new Date(year, month - 1, day);
  const hoy = new Date();

  hoy.setHours(0, 0, 0, 0);

  return seleccionada < hoy;
}

function reservaFinalizada(item: ReservaCalendario): boolean {
  const [year, month, day] = getFechaKey(item.fecha)
    .split("-")
    .map(Number);

  let hora = 0;
  let minuto = 0;
  let diaExtra = 0;

  switch (item.horario) {
    case "OCHO_UNA":
      hora = 1;
      diaExtra = 1;
      break;
    case "NUEVE_DOS":
      hora = 2;
      diaExtra = 1;
      break;
    case "CUATRO_NUEVE":
      hora = 21;
      break;
    case "CINCO_DIEZ":
      hora = 22;
      break;
    default:
      return false;
  }

  const fechaFin = new Date(year, month - 1, day, hora, minuto);
  fechaFin.setDate(fechaFin.getDate() + diaExtra);

  return new Date() >= fechaFin;
}

export default function CalendarioModal({
  abierto,
  fecha,
  tipo,
  lugar,
  reserva,
  reservasDia = [],
  bloqueo,
  disponibilidad,
  esAdmin = false,
  onCerrar,
  onLugarChange,
  onCrearReserva,
  onEditarReserva,
  onEliminarReserva,
  onBloquear,
  onDesbloquear,
}: CalendarioModalProps) {
  const [reservaAEliminar, setReservaAEliminar] =
    useState<string | null>(null);

  if (!abierto || !fecha) {
    return null;
  }

  const fechaFutura = fechaPermiteAcciones(fecha);
  const esDiaPasado = fechaEsPasada(fecha);
  const puedeAdministrarFecha = esAdmin && fechaFutura;
  const esVistaPalapa = lugar === "PALAPA";

  const bloqueoActivo =
    Boolean(bloqueo && bloqueo.activo !== false) ||
    Boolean(disponibilidad?.bloqueado);

  const reservasDelDia =
    reservasDia.length > 0
      ? reservasDia
      : reserva
        ? [reserva]
        : [];

  const reservasPalapa = reservasDelDia.filter(
    (item) => item.lugar === "PALAPA"
  );

  const reservasPresidente = reservasDelDia.filter(
    (item) => item.lugar === "SALON_PRESIDENTE"
  );

  const reservasPinata = reservasDelDia.filter(
    (item) => item.lugar === "SALON_PIÑATA"
  );

  const ocupadosPalapa = disponibilidad?.ocupados ?? reservasPalapa.length;
  const limitePalapa = disponibilidad?.limite ?? 5;
  const restantesPalapa = disponibilidad?.restantes ??
    Math.max(0, limitePalapa - ocupadosPalapa);

  const porcentajePalapa =
    limitePalapa > 0
      ? Math.min(100, (ocupadosPalapa / limitePalapa) * 100)
      : 0;

  const estaDisponiblePalapa =
    !bloqueoActivo &&
    (disponibilidad?.disponible ?? restantesPalapa > 0);

  const salonBloqueado =
    bloqueoActivo && bloqueo?.area === "SALON";

  function handleEliminar(item: ReservaCalendario) {
    if (!onEliminarReserva) return;

    if (reservaAEliminar !== item.id) {
      setReservaAEliminar(item.id);
      return;
    }

    onEliminarReserva(item);
    setReservaAEliminar(null);
  }

  function renderReserva(item: ReservaCalendario) {
    return (
      <div
        key={item.id}
        className="rounded-xl border border-gray-200 bg-white"
      >
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-semibold text-gray-800">
              {formatLugar(item.lugar)}
            </h4>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              Reservado
            </span>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
              Horario
            </p>

            <p className="mt-1 font-medium text-gray-800">
              {formatHorario(item.horario)}
            </p>
          </div>

          {!esAdmin && (
            <p className="text-sm text-gray-500">
              {item.esPropia
                ? "Esta es tu reserva."
                : "Este lugar tiene una reserva registrada."}
            </p>
          )}

          {esAdmin && item.user?.name && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                Socio
              </p>
              <p className="mt-1 font-medium text-gray-800">
                {item.user.name}
              </p>
            </div>
          )}

          {esAdmin && item.user?.accionNumber && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                Acción
              </p>
              <p className="mt-1 font-medium text-gray-800">
                {item.user.accionNumber}
              </p>
            </div>
          )}
        </div>

        {puedeAdministrarFecha && (
          <div className="flex flex-wrap gap-2 border-t border-gray-200 bg-gray-50 px-4 py-3">
            {onEditarReserva && (
              <button
                type="button"
                onClick={() => onEditarReserva(item)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                Editar
              </button>
            )}

            {onEliminarReserva && (
              <button
                type="button"
                onClick={() => handleEliminar(item)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  reservaAEliminar === item.id
                    ? "bg-red-700 text-white hover:bg-red-800"
                    : "border border-red-300 bg-white text-red-600 hover:bg-red-50"
                }`}
              >
                {reservaAEliminar === item.id
                  ? "Confirmar eliminación"
                  : "Eliminar"}
              </button>
            )}

            {reservaAEliminar === item.id && (
              <button
                type="button"
                onClick={() => setReservaAEliminar(null)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
              >
                Cancelar
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  function renderEstadoSalon(
    nombre: string,
    lugarSalon: LugarCalendario,
    reservasSalon: ReservaCalendario[]
  ) {
    const estaOcupado = reservasSalon.length > 0;


    return (
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-semibold text-gray-800">
            {nombre}
          </h4>

          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              salonBloqueado
                ? "bg-red-100 text-red-700"
                : estaOcupado
                  ? "bg-blue-100 text-blue-700"
                  : "bg-green-100 text-green-700"
            }`}
          >
            {salonBloqueado
              ? "Bloqueado"
              : estaOcupado
                ? "Reservado"
                : "Disponible"}
          </span>
        </div>

        {reservasSalon.length > 0 ? (
          <div className="mt-3 space-y-3">
            {reservasSalon.map(renderReserva)}
          </div>
        ) : (
          <p className="mt-2 text-sm text-gray-500">
            No tiene reservas registradas para esta fecha.
          </p>
        )}

        {puedeAdministrarFecha &&
          !salonBloqueado &&
          !estaOcupado &&
          onCrearReserva && (
            <button
              type="button"
              onClick={() => onCrearReserva(lugarSalon)}
              className="mt-3 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Crear reserva · {nombre}
            </button>
          )}
      </div>
    );
  }

if (esDiaPasado) { {    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            onCerrar();
          }
        }}
      >
        <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                {formatFechaLarga(fecha!)}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Resumen del día
              </p>
            </div>

            <button
              type="button"
              onClick={onCerrar}
              className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
              aria-label="Cerrar"
            >
              ✕
            </button>
          </div>

          <div className="space-y-3 p-5">
            {esVistaPalapa ? (
              reservasPalapa.length > 0 ? (
                reservasPalapa.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 p-4"
                  >
                    <div>
                      <p className="font-semibold text-gray-800">
                        Palapa
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {formatHorario(item.horario)}
                      </p>
                    </div>

                    <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-medium text-gray-600">
                      Finalizada
                    </span>
                  </div>
                ))
              ) : (
                <p className="rounded-xl bg-gray-50 p-4 text-center text-sm text-gray-500">
                  No hubo reservas de Palapa este día.
                </p>
              )
            ) : (
              <>
                {[
                  {
                    nombre: "Salón Presidente",
                    reservas: reservasPresidente,
                  },
                  {
                    nombre: "Salón Piñata",
                    reservas: reservasPinata,
                  },
                ].map((salon) => (
                  <div
                    key={salon.nombre}
                    className="rounded-xl bg-gray-50 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-gray-800">
                        {salon.nombre}
                      </p>

                      <span className="rounded-full bg-gray-200 px-3 py-1 text-xs font-medium text-gray-600">
                        {salon.reservas.length > 0
                          ? "Finalizada"
                          : "Sin reserva"}
                      </span>
                    </div>

                    {salon.reservas.map((item) => (
                      <p
                        key={item.id}
                        className="mt-2 text-sm text-gray-500"
                      >
                        {formatHorario(item.horario)}
                      </p>
                    ))}
                  </div>
                ))}
              </>
            )}
          </div>

          <div className="border-t border-gray-100 p-4">
            <button
              type="button"
              onClick={onCerrar}
              className="w-full rounded-xl bg-gray-100 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-200"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onCerrar();
        }
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">
{formatFechaLarga(fecha!)}
           </h2>

            <p className="mt-1 text-sm text-gray-500">
              Disponibilidad de {esVistaPalapa ? "Palapa" : "Salón"}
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

        <div className="max-h-[75vh] space-y-5 overflow-y-auto p-5">
          {esAdmin && !fechaFutura && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-800">
                Fecha no disponible para acciones administrativas
              </p>
              <p className="mt-1 text-sm text-amber-700">
                Solo puedes crear, editar, eliminar reservas o administrar bloqueos a partir de mañana.
              </p>
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Área
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setReservaAEliminar(null);
                  onLugarChange("PALAPA");
                }}
                className={`rounded-xl border px-3 py-3 text-sm font-medium transition ${
                  esVistaPalapa
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                    : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                Palapa
              </button>

              <button
                type="button"
                onClick={() => {
                  setReservaAEliminar(null);
                  onLugarChange("SALON_PRESIDENTE");
                }}
                className={`rounded-xl border px-3 py-3 text-sm font-medium transition ${
                  !esVistaPalapa
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                    : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
                }`}
              >
                Salón
              </button>
            </div>
          </div>

          {bloqueoActivo && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <h3 className="font-semibold text-red-800">
                Área bloqueada
              </h3>

              <p className="mt-1 text-sm text-red-700">
                {bloqueo?.motivo ||
                  disponibilidad?.motivo ||
                  "Esta área no está disponible para reservas."}
              </p>

              {esAdmin && bloqueo && onDesbloquear && (
                <button
                  type="button"
onClick={() => {
  if (bloqueo && onDesbloquear) {
    onDesbloquear(bloqueo);
  }
}}                  className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                >
                  Desbloquear área
                </button>
              )}
            </div>
          )}

          {esVistaPalapa ? (
            <>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      Disponibilidad de Palapa
                    </h3>
                    <p className="text-sm text-gray-500">
                      Capacidad compartida entre horarios
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      bloqueoActivo
                        ? "bg-red-100 text-red-700"
                        : estaDisponiblePalapa
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                    }`}
                  >
                    {bloqueoActivo
                      ? "Bloqueado"
                      : estaDisponiblePalapa
                        ? "Disponible"
                        : "Sin disponibilidad"}
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">
                      Reservas del día
                    </span>
                    <span className="font-semibold text-gray-900">
                      {ocupadosPalapa} de {limitePalapa}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className={`h-full rounded-full transition-all ${
                        ocupadosPalapa >= limitePalapa
                          ? "bg-red-600"
                          : ocupadosPalapa >= limitePalapa - 1
                            ? "bg-yellow-500"
                            : "bg-emerald-500"
                      }`}
                      style={{ width: `${porcentajePalapa}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg bg-white p-3 text-center">
                      <div className="text-2xl font-bold text-gray-800">
                        {ocupadosPalapa}
                      </div>
                      <div className="text-xs text-gray-500">
                        Ocupados
                      </div>
                    </div>

                    <div className="rounded-lg bg-white p-3 text-center">
                      <div className="text-2xl font-bold text-gray-800">
                        {restantesPalapa}
                      </div>
                      <div className="text-xs text-gray-500">
                        Disponibles
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-semibold text-gray-800">
                  Reservas de Palapa
                </h3>

                {reservasPalapa.length > 0 ? (
                  <div className="space-y-3">
                    {reservasPalapa.map(renderReserva)}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-5 text-center">
                    <p className="font-medium text-gray-700">
                      No hay reservas de Palapa para esta fecha.
                    </p>
                  </div>
                )}
              </div>

              {puedeAdministrarFecha &&
                !bloqueoActivo &&
                onCrearReserva && (
                  <button
                    type="button"
onClick={() => {
  if (onCrearReserva) {
    onCrearReserva("PALAPA");
  }
}}                    disabled={!estaDisponiblePalapa}
                    className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    {estaDisponiblePalapa
                      ? "Crear reserva de Palapa"
                      : "No hay disponibilidad"}
                  </button>
                )}
            </>
          ) : (
            <>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <h3 className="font-semibold text-gray-800">
                  Disponibilidad de Salón
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Presidente y Piñata son espacios independientes. Cada uno permite una reserva por fecha.
                </p>
              </div>

              {renderEstadoSalon(
                "Salón Presidente",
                "SALON_PRESIDENTE",
                reservasPresidente
              )}

              {renderEstadoSalon(
                "Salón Piñata",
                "SALON_PIÑATA",
                reservasPinata
              )}

              {puedeAdministrarFecha &&
                !salonBloqueado &&
                onBloquear && (
                  <button
                    type="button"
                    onClick={onBloquear}
                    className="w-full rounded-xl border border-red-300 bg-white px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    Bloquear ambos salones
                  </button>
                )}
            </>
          )}
        </div>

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
}