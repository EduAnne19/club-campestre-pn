
"use client";

import type {
  BloqueoCalendario,
  ReservaCalendario,
  TipoReserva,
} from "./calendario.types";

type DisponibilidadModal = {
  disponible: boolean;
  bloqueado: boolean;
  motivo?: string;
  ocupados: number;
  restantes: number;
  limite: number;
};

type CalendarioModalProps = {
  abierto: boolean;
  fecha?: string;
  tipo: TipoReserva;
  reserva?: ReservaCalendario | null;
  bloqueo?: BloqueoCalendario | null;
  disponibilidad?: DisponibilidadModal | null;
  esAdmin?: boolean;
  onCerrar: () => void;
  onTipoChange?: (tipo: TipoReserva) => void;
  onCrearReserva?: () => void;
  onEditarReserva?: (reserva: ReservaCalendario) => void;
  onEliminarReserva?: (reserva: ReservaCalendario) => void;
  onBloquear?: () => void;
  onDesbloquear?: (bloqueo: BloqueoCalendario) => void;
};

function formatearFecha(fecha?: string): string {
  if (!fecha) return "Fecha no seleccionada";

  const [year, month, day] = fecha.slice(0, 10).split("-").map(Number);

  if (!year || !month || !day) return fecha;

  const fechaLocal = new Date(year, month - 1, day);

  return fechaLocal.toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function fechaPermiteAcciones(fecha?: string): boolean {
  if (!fecha) return false;

  const [year, month, day] = fecha.slice(0, 10).split("-").map(Number);

  if (!year || !month || !day) return false;

  const fechaSeleccionada = new Date(year, month - 1, day);
  const manana = new Date();

  manana.setHours(0, 0, 0, 0);
  manana.setDate(manana.getDate() + 1);

  return fechaSeleccionada >= manana;
}

function nombreTipo(tipo: TipoReserva): string {
  return tipo === "SALON" ? "Salones" : "Palapas";
}

export default function CalendarioModal({
  abierto,
  fecha,
  tipo,
  reserva,
  bloqueo,
  disponibilidad,
  esAdmin = false,
  onCerrar,
  onTipoChange,
  onCrearReserva,
  onEditarReserva,
  onEliminarReserva,
  onBloquear,
  onDesbloquear,
}: CalendarioModalProps) {
  if (!abierto) return null;

  const fechaFutura = fechaPermiteAcciones(fecha);
  const puedeAdministrarFecha = esAdmin && fechaFutura;

  const puedeReservar =
    puedeAdministrarFecha &&
    !bloqueo &&
    (disponibilidad?.disponible ?? false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onCerrar}
      role="presentation"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="calendario-modal-titulo"
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-4">
          <div>
            <h2
              id="calendario-modal-titulo"
              className="text-lg font-bold text-gray-900"
            >
              {formatearFecha(fecha)}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Disponibilidad de {nombreTipo(tipo).toLowerCase()}
            </p>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="rounded-lg px-3 py-1 text-xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
            aria-label="Cerrar ventana"
          >
            
          </button>
        </div>

        <div className="space-y-5 p-5">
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

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onTipoChange?.("PALAPA")}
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
              onClick={() => onTipoChange?.("SALON")}
              className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                tipo === "SALON"
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              Salones
            </button>
          </div>

          {bloqueo && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <h3 className="font-semibold text-red-800">
                Área bloqueada
              </h3>

              <p className="mt-1 text-sm text-red-700">
                {bloqueo.motivo ||
                  "Esta área no está disponible para reservas."}
              </p>
            </div>
          )}

          {disponibilidad && (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <div className="flex items-center justify-between gap-3">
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
                    bloqueo || disponibilidad.bloqueado
                      ? "bg-red-100 text-red-700"
                      : disponibilidad.disponible
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                  }`}
                >
                  {bloqueo || disponibilidad.bloqueado
                    ? "Bloqueado"
                    : disponibilidad.disponible
                      ? "Disponible"
                      : "Ocupado"}
                </span>
              </div>

              {tipo === "PALAPA" && (
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Reservas del día</span>
                    <span className="font-medium text-gray-900">
                      {disponibilidad.ocupados} de {disponibilidad.limite}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{
                        width: `${
                          disponibilidad.limite > 0
                            ? Math.min(
                                100,
                                (disponibilidad.ocupados /
                                  disponibilidad.limite) *
                                  100
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>

                  <p className="text-sm text-gray-600">
                    Lugares disponibles: {disponibilidad.restantes}
                  </p>
                </div>
              )}
            </div>
          )}

          {reserva && (
            <div className="rounded-xl border border-gray-200 p-4">
              <h3 className="font-semibold text-gray-900">
                Reserva registrada
              </h3>

              <p className="mt-2 text-sm text-gray-700">
                <span className="font-medium">Lugar:</span>{" "}
                {reserva.lugar}
              </p>

              {reserva.user?.name && (
                <p className="mt-1 text-sm text-gray-700">
                  <span className="font-medium">Socio:</span>{" "}
                  {reserva.user.name}
                </p>
              )}

              {reserva.user?.accionNumber && (
                <p className="mt-1 text-sm text-gray-700">
                  <span className="font-medium">Acción:</span>{" "}
                  {reserva.user.accionNumber}
                </p>
              )}

              {reserva.horario && (
                <p className="mt-1 text-sm text-gray-700">
                  <span className="font-medium">Horario:</span>{" "}
                  {reserva.horario}
                </p>
              )}
            </div>
          )}

          {puedeAdministrarFecha && (
            <div className="grid gap-2 sm:grid-cols-2">
              {onCrearReserva && !bloqueo && (
                <button
                  type="button"
                  onClick={onCrearReserva}
                  disabled={!puedeReservar}
                  className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  Reservar
                </button>
              )}

              {reserva && onEditarReserva && (
                <button
                  type="button"
                  onClick={() => onEditarReserva(reserva)}
                  className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                >
                  Editar reserva
                </button>
              )}

              {reserva && onEliminarReserva && (
                <button
                  type="button"
                  onClick={() => onEliminarReserva(reserva)}
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                >
                  Eliminar reserva
                </button>
              )}

              {!bloqueo && !reserva && onBloquear && (
                <button
                  type="button"
                  onClick={onBloquear}
                  className="rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                >
                  Bloquear área
                </button>
              )}

              {bloqueo && onDesbloquear && (
                <button
                  type="button"
                  onClick={() => onDesbloquear(bloqueo)}
                  className="rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
                >
                  Desbloquear área
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-gray-200 px-5 py-4">
          <button
            type="button"
            onClick={onCerrar}
            className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
