"use client";

import { useEffect, useMemo, useState } from "react";

import type {
  TipoReserva,
} from "./calendario.types";

import {
  RULES,
} from "@/lib/reservas/rules";

type User = {
  id: string;
  name: string;
  accionNumber?: string;
};

type HorarioReserva =
  | "OCHO_UNA"
  | "NUEVE_DOS"
  | "CUATRO_NUEVE"
  | "CINCO_DIEZ";

type Disponibilidad = {
  disponible: boolean;
  bloqueado: boolean;
  reservas?: Array<{
    id: string;
    lugar: string;
    horario: string;
    userId?: string;
  }>;
  ocupados: number;
  restantes: number;
  limite: number;
  motivo?: string;
};

type ReservaCalendarioForm = {
  userId: string;
  tipo: TipoReserva;
  lugar: string;
  horario: HorarioReserva | "";
  fecha: string;
};

type ReservaCalendarioModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
  defaultDate?: string;
  tipoInicial: TipoReserva;
};

const EMPTY_FORM: ReservaCalendarioForm = {
  userId: "",
  tipo: "PALAPA",
  lugar: "",
  horario: "",
  fecha: "",
};

const HORARIOS_VALIDOS: HorarioReserva[] = [
  "OCHO_UNA",
  "NUEVE_DOS",
  "CUATRO_NUEVE",
  "CINCO_DIEZ",
];

function esHorarioValido(
  horario: string,
): horario is HorarioReserva {
  return HORARIOS_VALIDOS.includes(
    horario as HorarioReserva,
  );
}

function obtenerNombreLugar(
  lugar: string,
) {
  switch (lugar) {
    case "SALON_PRESIDENTE":
      return "Salón Presidente";

    case "SALON_PIÑATA":
      return "Salón Piñata";

    case "PALAPA":
      return "Palapa";

    default:
      return lugar;
  }
}

function obtenerNombreHorario(
  horario: HorarioReserva,
) {
  switch (horario) {
    case "OCHO_UNA":
      return "8:00 PM - 1:00 AM";

    case "NUEVE_DOS":
      return "9:00 PM - 2:00 AM";

    case "CUATRO_NUEVE":
      return "4:00 PM - 9:00 PM";

    case "CINCO_DIEZ":
      return "5:00 PM - 10:00 PM";

    default:
      return horario;
  }
}

function obtenerFechaMinima() {
  const fecha = new Date();

  fecha.setDate(
    fecha.getDate() + 1,
  );

  const año = fecha.getFullYear();

  const mes = String(
    fecha.getMonth() + 1,
  ).padStart(2, "0");

  const dia = String(
    fecha.getDate(),
  ).padStart(2, "0");

  return `${año}-${mes}-${dia}`;
}

export default function ReservaCalendarioModal({
  isOpen,
  onClose,
  onSuccess,
  defaultDate,
  tipoInicial,
}: ReservaCalendarioModalProps) {
  const [users, setUsers] =
    useState<User[]>([]);

  const [
    sociosConReserva,
    setSociosConReserva,
  ] = useState<string[]>([]);

  const [form, setForm] =
    useState<ReservaCalendarioForm>(
      () => ({
        ...EMPTY_FORM,
        tipo: tipoInicial,
        fecha:
          defaultDate ?? "",
      }),
    );

  const [
    disponibilidad,
    setDisponibilidad,
  ] =
    useState<Disponibilidad | null>(
      null,
    );

  const [
    usersLoaded,
    setUsersLoaded,
  ] = useState(false);

  const [
    guardando,
    setGuardando,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    busquedaSocio,
    setBusquedaSocio,
  ] = useState("");

  const [
    mostrarResultadosSocio,
    setMostrarResultadosSocio,
  ] = useState(false);

  const [minDate] = useState(
    obtenerFechaMinima,
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let activo = true;

    async function cargarDatos() {
      try {
        const [
          usersResponse,
          activosResponse,
        ] = await Promise.all([
          fetch("/api/user", {
            cache: "no-store",
          }),

          fetch(
            "/api/reservas/activas",
            {
              cache: "no-store",
            },
          ),
        ]);

        if (!usersResponse.ok) {
          throw new Error(
            "No se pudieron cargar los socios.",
          );
        }

        if (!activosResponse.ok) {
          throw new Error(
            "No se pudieron consultar las reservas activas de los socios.",
          );
        }

        const usersData =
          (await usersResponse.json()) as User[];

        const activosData =
          (await activosResponse.json()) as {
            userIds?: unknown;
          };

        if (
          !Array.isArray(
            activosData.userIds,
          )
        ) {
          throw new Error(
            "La respuesta de reservas activas no tiene un formato válido.",
          );
        }

        const sociosActivos =
          activosData.userIds.filter(
            (
              id,
            ): id is string =>
              typeof id === "string",
          );

        if (!activo) {
          return;
        }

        setUsers(usersData);

        setSociosConReserva(
          sociosActivos,
        );

        setUsersLoaded(true);
      } catch (requestError) {
        if (!activo) {
          return;
        }

        setError(
          requestError instanceof
            Error
            ? requestError.message
            : "No se pudieron cargar los socios.",
        );

        setUsersLoaded(true);
      }
    }

    void cargarDatos();

    return () => {
      activo = false;
    };
  }, [isOpen]);

  const loadingUsers =
    isOpen && !usersLoaded;

  const sociosFiltrados =
    useMemo(() => {
      const texto =
        busquedaSocio
          .trim()
          .toLowerCase();

      if (!texto) {
        return users.slice(0, 10);
      }

      return users
        .filter((user) => {
          const nombre =
            user.name
              ?.toLowerCase() ??
            "";

          const accion =
            user.accionNumber
              ?.toLowerCase() ??
            "";

          return (
            nombre.includes(texto) ||
            accion.includes(texto)
          );
        })
        .slice(0, 10);
    }, [
      users,
      busquedaSocio,
    ]);

  const usuarioSeleccionado =
    useMemo(() => {
      return users.find(
        (user) =>
          user.id ===
          form.userId,
      );
    }, [
      users,
      form.userId,
    ]);

const lugaresPermitidos = useMemo(() => {
  const lugares = Object.entries(RULES).filter(
    ([, regla]) => regla.tipo === form.tipo,
  );

  // Las palapas conservan su comportamiento actual.
  if (form.tipo !== "SALON") {
    return lugares.map(([lugar]) => ({
      value: lugar,
      label: obtenerNombreLugar(lugar),
    }));
  }

  // No mostrar salones hasta confirmar su disponibilidad.
  if (!disponibilidad || disponibilidad.bloqueado) {
    return [];
  }

  // Identificar los salones que ya tienen una reserva ese día.
  const lugaresOcupados = new Set(
    (disponibilidad.reservas ?? []).map(
      (reserva) => reserva.lugar,
    ),
  );

  // Mostrar únicamente los salones libres.
  return lugares
    .filter(([lugar]) => !lugaresOcupados.has(lugar))
    .map(([lugar]) => ({
      value: lugar,
      label: obtenerNombreLugar(lugar),
    }));
}, [form.tipo, disponibilidad]);

  const horariosPermitidos =
    useMemo(() => {
      const horarios =
        new Set<HorarioReserva>();

      Object.values(RULES).forEach(
        (regla) => {
          if (
            regla.tipo !==
            form.tipo
          ) {
            return;
          }

          regla.horarios.forEach(
            (horario) => {
              if (
                esHorarioValido(
                  horario,
                )
              ) {
                horarios.add(
                  horario,
                );
              }
            },
          );
        },
      );

      return Array.from(
        horarios,
      );
    }, [form.tipo]);

  const diaPermitido =
    useMemo(() => {
      if (!form.fecha) {
        return false;
      }

      const fecha = new Date(
        `${form.fecha}T12:00:00`,
      );

      const dia =
        fecha.getDay();

      const reglas =
        Object.values(
          RULES,
        ).filter(
          (regla) =>
            regla.tipo ===
            form.tipo,
        );

      return reglas.some(
        (regla) =>
          regla.diasPermitidos.includes(
            dia,
          ),
      );
    }, [
      form.fecha,
      form.tipo,
    ]);

  useEffect(() => {
    if (
      !isOpen ||
      !form.fecha ||
      !diaPermitido
    ) {
      return;
    }

    let activo = true;

    async function consultarDisponibilidad() {
      try {
        const response =
          await fetch(
            "/api/reservas/disponibilidad",
            {
              method: "POST",
              headers: {
                "Content-Type":
                  "application/json",
              },
              body: JSON.stringify({
                fecha:
                  form.fecha,
                tipo:
                  form.tipo,
                horario:
                  form.horario ||
                  undefined,
              }),
            },
          );

        const data =
          (await response.json()) as Disponibilidad;

        if (!activo) {
          return;
        }

        if (!response.ok) {
          setDisponibilidad(
            null,
          );
          return;
        }

        setDisponibilidad(
          data,
        );
      } catch {
        if (activo) {
          setDisponibilidad(
            null,
          );
        }
      }
    }

    void consultarDisponibilidad();

    return () => {
      activo = false;
    };
  }, [
    isOpen,
    form.fecha,
    form.tipo,
    form.horario,
    diaPermitido,
  ]);

  function cambiarTipo(
    tipo: TipoReserva,
  ) {
    setForm((actual) => ({
      ...actual,
      tipo,
      lugar: "",
      horario: "",
    }));

    setDisponibilidad(null);
  }

  function cambiarFecha(
    fecha: string,
  ) {
    setForm((actual) => ({
      ...actual,
      fecha,
      lugar: "",
      horario: "",
    }));

    setDisponibilidad(null);
  }

function cambiarLugar(
  lugar: string,
) {
  setForm((actual) => ({
    ...actual,
    lugar,
    horario: "",
  }));
}

  function cambiarHorario(
    horario: string,
  ) {
    setForm((actual) => ({
      ...actual,
      horario:
        esHorarioValido(
          horario,
        )
          ? horario
          : "",
    }));
  }

  function seleccionarSocio(
    user: User,
  ) {
    const tieneReserva =
      sociosConReserva.includes(
        user.id,
      );

    if (tieneReserva) {
      return;
    }

    setForm((actual) => ({
      ...actual,
      userId: user.id,
    }));

    setBusquedaSocio(
      `${user.name} — Acción #${
        user.accionNumber ?? ""
      }`,
    );

    setMostrarResultadosSocio(
      false,
    );
  }

  function cambiarBusquedaSocio(
    valor: string,
  ) {
    setBusquedaSocio(valor);

    setMostrarResultadosSocio(
      true,
    );

    setForm((actual) => ({
      ...actual,
      userId: "",
    }));
  }

  async function guardarReserva() {
    setError("");

    if (!form.fecha) {
      setError(
        "Selecciona una fecha.",
      );
      return;
    }

    if (form.fecha < minDate) {
      setError(
        "La reserva debe realizarse como mínimo para mañana.",
      );
      return;
    }

    if (!diaPermitido) {
      setError(
        "La fecha seleccionada no está permitida para esta área.",
      );
      return;
    }

    if (!form.userId) {
      setError(
        "Selecciona un socio.",
      );
      return;
    }

    if (
      sociosConReserva.includes(
        form.userId,
      )
    ) {
      setError(
        "El socio seleccionado ya tiene una reserva activa.",
      );
      return;
    }

    if (!form.lugar) {
      setError(
        "Selecciona un lugar.",
      );
      return;
    }

    if (!form.horario) {
      setError(
        "Selecciona un horario.",
      );
      return;
    }

    if (
      !esHorarioValido(
        form.horario,
      )
    ) {
      setError(
        "El horario seleccionado no es válido.",
      );
      return;
    }

    if (!disponibilidad) {
  setError(
    "No se ha podido confirmar la disponibilidad. Intenta nuevamente.",
  );
  return;
}

if (form.tipo === "SALON") {
  const salonOcupado = (
    disponibilidad.reservas ?? []
  ).some(
    (reserva) => reserva.lugar === form.lugar,
  );

  if (salonOcupado) {
    setError(
      "Ese salón ya está reservado para esa fecha. Selecciona el otro salón.",
    );

    setForm((actual) => ({
      ...actual,
      lugar: "",
      horario: "",
    }));

    return;
  }
}
    if (disponibilidad?.bloqueado) {
      setError(
        disponibilidad.motivo ??
          "El área está bloqueada para esta fecha.",
      );
      return;
    }

    if (
      disponibilidad &&
      !disponibilidad.disponible
    ) {
      setError(
        "No hay disponibilidad para esta fecha.",
      );
      return;
    }

    setGuardando(true);

    try {
      const response =
        await fetch(
          "/api/reservas",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
            },
            body: JSON.stringify({
              userId:
                form.userId,
              tipo:
                form.tipo,
              lugar:
                form.lugar,
              horario:
                form.horario,
              fecha:
                form.fecha,
            }),
          },
        );

      const data =
        (await response
          .json()
          .catch(
            () => null,
          )) as
          | {
              error?: string;
            }
          | null;

      if (!response.ok) {
        throw new Error(
          data?.error ??
            "No se pudo crear la reserva.",
        );
      }

      await onSuccess();
    } catch (requestError) {
      setError(
        requestError instanceof
          Error
          ? requestError.message
          : "No se pudo crear la reserva.",
      );
    } finally {
      setGuardando(false);
    }
  }

  if (!isOpen) {
    return null;
  }

  const hayDisponibilidad =
    disponibilidad?.disponible ??
    true;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">
              Nueva reserva
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Registra una reserva desde el calendario.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-xl text-gray-500 hover:bg-gray-100 hover:text-gray-800"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Área
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  cambiarTipo(
                    "SALON",
                  )
                }
                className={`rounded-lg border px-4 py-2.5 text-sm font-medium ${
                  form.tipo ===
                  "SALON"
                    ? "border-blue-600 bg-blue-600 text-white"
                    : "border-gray-300 bg-white text-gray-700"
                }`}
              >
                Salones
              </button>

              <button
                type="button"
                onClick={() =>
                  cambiarTipo(
                    "PALAPA",
                  )
                }
                className={`rounded-lg border px-4 py-2.5 text-sm font-medium ${
                  form.tipo ===
                  "PALAPA"
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-gray-300 bg-white text-gray-700"
                }`}
              >
                Palapas
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="reserva-calendario-fecha"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Fecha
            </label>

            <input
              id="reserva-calendario-fecha"
              type="date"
              value={form.fecha}
              min={minDate}
              onChange={(event) =>
                cambiarFecha(
                  event.target.value,
                )
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="relative">
            <label
              htmlFor="reserva-calendario-socio"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Socio
            </label>

            <input
              id="reserva-calendario-socio"
              type="text"
              value={
                busquedaSocio
              }
              onChange={(event) =>
                cambiarBusquedaSocio(
                  event.target
                    .value,
                )
              }
              onFocus={() =>
                setMostrarResultadosSocio(
                  true,
                )
              }
              placeholder={
                loadingUsers
                  ? "Cargando socios..."
                  : "Buscar por nombre o acción..."
              }
              disabled={
                loadingUsers
              }
              autoComplete="off"
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 disabled:bg-gray-100"
            />

            {usuarioSeleccionado &&
              !mostrarResultadosSocio && (
                <p className="mt-1.5 text-xs text-gray-500">
                  Socio seleccionado:{" "}
                  {
                    usuarioSeleccionado.name
                  }
                </p>
              )}

            {mostrarResultadosSocio &&
              !loadingUsers && (
                <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                  {sociosFiltrados.length >
                  0 ? (
                    sociosFiltrados.map(
                      (user) => {
                        const tieneReserva =
                          sociosConReserva.includes(
                            user.id,
                          );

                        return (
                          <button
                            key={
                              user.id
                            }
                            type="button"
                            disabled={
                              tieneReserva
                            }
                            onClick={() =>
                              seleccionarSocio(
                                user,
                              )
                            }
                            className={`w-full border-b border-gray-100 p-4 text-left transition last:border-b-0 ${
                              tieneReserva
                                ? "cursor-not-allowed bg-gray-50 text-gray-400"
                                : "hover:bg-emerald-50"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div
                                  className={`truncate font-semibold ${
                                    tieneReserva
                                      ? "text-gray-400"
                                      : "text-gray-800"
                                  }`}
                                >
                                  {
                                    user.name
                                  }
                                </div>

                                <div
                                  className={`text-sm ${
                                    tieneReserva
                                      ? "text-gray-400"
                                      : "text-gray-500"
                                  }`}
                                >
                                  Acción #
                                  {
                                    user.accionNumber ??
                                    "Sin número"
                                  }
                                </div>
                              </div>

                              {tieneReserva ? (
                                <span className="whitespace-nowrap text-xs font-semibold text-red-500">
                                  Ya tiene reserva
                                </span>
                              ) : (
                                <span className="whitespace-nowrap text-xs font-semibold text-emerald-600">
                                  Disponible
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      },
                    )
                  ) : (
                    <div className="px-4 py-3 text-sm text-gray-500">
                      No se encontraron socios.
                    </div>
                  )}
                </div>
              )}
          </div>

          <div>
            <label
              htmlFor="reserva-calendario-lugar"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Lugar
            </label>

            <select
              id="reserva-calendario-lugar"
              value={form.lugar}
              onChange={(event) =>
                cambiarLugar(
                  event.target.value,
                )
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">
                Selecciona un lugar
              </option>

              {lugaresPermitidos.map(
                (lugar) => (
                  <option
                    key={
                      lugar.value
                    }
                    value={
                      lugar.value
                    }
                  >
                    {lugar.label}
                  </option>
                ),
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="reserva-calendario-horario"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Horario
            </label>

            <select
              id="reserva-calendario-horario"
              value={
                form.horario
              }
              onChange={(event) =>
                cambiarHorario(
                  event.target
                    .value,
                )
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">
                Selecciona un horario
              </option>

              {horariosPermitidos.map(
                (horario) => (
                  <option
                    key={
                      horario
                    }
                    value={
                      horario
                    }
                  >
                    {
                      obtenerNombreHorario(
                        horario,
                      )
                    }
                  </option>
                ),
              )}
            </select>
          </div>

          {!diaPermitido &&
            form.fecha && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                Esta área no permite reservas en el día seleccionado.
              </div>
            )}

          {disponibilidad && (
            <div
              className={`rounded-lg border px-4 py-3 text-sm ${
                disponibilidad.disponible
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {disponibilidad.bloqueado
                ? disponibilidad.motivo ??
                  "El área está bloqueada."
                : disponibilidad.disponible
                  ? `Disponible. Quedan ${disponibilidad.restantes} espacios.`
                  : "No hay disponibilidad para esta fecha."}
            </div>
          )}
        </div>

        <div className="flex gap-2 border-t border-gray-200 bg-gray-50 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={
              guardarReserva
            }
            disabled={
              guardando ||
              loadingUsers ||
              !diaPermitido ||
              !form.userId ||
              !form.lugar ||
              !form.horario ||
              !hayDisponibilidad
            }
            className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            {guardando
              ? "Guardando..."
              : "Guardar reserva"}
          </button>
        </div>
      </div>
    </div>
  );
}