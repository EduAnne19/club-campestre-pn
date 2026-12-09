"use client";

import { useMemo, useState } from "react";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";

import type {
  EventMountArg,
} from "@fullcalendar/core";

import type {
  BloqueoCalendario,
  CalendarioProps,
  EventoCalendario,
  ReservaCalendario,
  TipoReserva,
} from "./calendario.types";

import CalendarioAnual from "./calendarioAnual";
import CalendarioFiltros, {
  type FiltroCalendario,
} from "./calendarioFiltros";
import CalendarioModal from "./calendarioModal";

import { crearEventosCalendario } from "./calendarioEventos";

type CalendarioPropsExtendido = CalendarioProps & {
  onSeleccionarFecha?: (fecha: string) => void;

  onCrearReserva?: (
    fecha: string,
    tipo: TipoReserva
  ) => void;

  onEditarReserva?: (
    reserva: ReservaCalendario
  ) => void;

  onEliminarReserva?: (
    reserva: ReservaCalendario
  ) => void | Promise<void>;

  onBloquear?: (
    fecha: string,
    tipo: TipoReserva
  ) => void;

  onDesbloquear?: (
    bloqueo: BloqueoCalendario
  ) => void;
};

type DisponibilidadModal = {
  disponible: boolean;
  bloqueado: boolean;
  motivo?: string;
  ocupados: number;
  restantes: number;
  limite: number;
};

type TooltipCalendario = {
  visible: boolean;
  x: number;
  y: number;
  titulo: string;
  detalles: string[];
};

function obtenerFechaFinReserva(
  reserva: ReservaCalendario
): Date {
  const fechaTexto = reserva.fecha
    .toString()
    .slice(0, 10);

  const [año, mes, dia] =
    fechaTexto.split("-").map(Number);

  const fechaFin = new Date(
    año,
    mes - 1,
    dia
  );

  switch (reserva.horario) {
    case "OCHO_UNA":
      fechaFin.setDate(
        fechaFin.getDate() + 1
      );
      fechaFin.setHours(1, 0, 0, 0);
      break;

    case "NUEVE_DOS":
      fechaFin.setDate(
        fechaFin.getDate() + 1
      );
      fechaFin.setHours(2, 0, 0, 0);
      break;

    case "CUATRO_NUEVE":
      fechaFin.setHours(21, 0, 0, 0);
      break;

    case "CINCO_DIEZ":
      fechaFin.setHours(22, 0, 0, 0);
      break;

    default:
      fechaFin.setHours(23, 59, 59, 999);
      break;
  }

  return fechaFin;
}

function reservaEstaFinalizada(
  reserva: ReservaCalendario
): boolean {
  return (
    obtenerFechaFinReserva(reserva) <=
    new Date()
  );
}

function obtenerTextoHorario(
  horario: ReservaCalendario["horario"]
): string {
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

function obtenerNombreLugar(
  reserva: ReservaCalendario
): string {
  switch (reserva.lugar) {
    case "SALON_PRESIDENTE":
      return "Salón Presidente";

    case "SALON_PIÑATA":
      return "Salón Piñata";

    case "PALAPA":
      return "Palapa";

    default:
      return reserva.lugar;
  }
}

function formatearFechaTooltip(
  fecha: string
): string {
  const [año, mes, dia] =
    fecha.split("-").map(Number);

  const fechaLocal = new Date(
    año,
    mes - 1,
    dia
  );

  return fechaLocal.toLocaleDateString(
    "es-MX",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
    }
  );
}

function fechaPermiteAcciones(
  fecha: string
): boolean {
  const [año, mes, dia] =
    fecha.split("-").map(Number);

  const fechaSeleccionada = new Date(
    año,
    mes - 1,
    dia
  );

  const mañana = new Date();

  mañana.setHours(0, 0, 0, 0);
  mañana.setDate(
    mañana.getDate() + 1
  );

  return fechaSeleccionada >= mañana;
}

export default function Calendario({
  reservas,
  bloqueos = [],
  esAdmin = false,

  onSeleccionarFecha,
  onCrearReserva,
  onEditarReserva,
  onEliminarReserva,
  onBloquear,
  onDesbloquear,
}: CalendarioPropsExtendido) {
  const añoActual = new Date().getFullYear();

  const [añoSeleccionado, setAñoSeleccionado] =
    useState(añoActual);

  const [mesSeleccionado, setMesSeleccionado] =
    useState<Date | null>(null);

  const [tipoFiltro, setTipoFiltro] =
    useState<FiltroCalendario>("TODOS");

  const [socioFiltro, setSocioFiltro] =
    useState("");

  const [mostrarHistorial, setMostrarHistorial] =
    useState(false);

  const [modalAbierto, setModalAbierto] =
    useState(false);

  const [fechaSeleccionada, setFechaSeleccionada] =
    useState<string | undefined>();

  const [tipoModal, setTipoModal] =
    useState<TipoReserva>("PALAPA");

  const [reservaSeleccionada, setReservaSeleccionada] =
    useState<ReservaCalendario | null>(null);

  const [bloqueoSeleccionado, setBloqueoSeleccionado] =
    useState<BloqueoCalendario | null>(null);

  const [tooltip, setTooltip] =
    useState<TooltipCalendario>({
      visible: false,
      x: 0,
      y: 0,
      titulo: "",
      detalles: [],
    });

  const reservasVigentes = useMemo(() => {
    return reservas.filter(
      (reserva) =>
        !reservaEstaFinalizada(reserva)
    );
  }, [reservas]);

  const reservasHistoricas = useMemo(() => {
    return reservas.filter(
      (reserva) =>
        reservaEstaFinalizada(reserva)
    );
  }, [reservas]);

  const reservasParaMostrar = useMemo(() => {
    if (!esAdmin || mostrarHistorial) {
      return reservas;
    }

    return reservasVigentes;
  }, [
    esAdmin,
    mostrarHistorial,
    reservas,
    reservasVigentes,
  ]);

  const reservasFiltradas = useMemo(() => {
    return reservasParaMostrar.filter(
      (reserva) => {
        let coincideLugar = true;

        if (
          tipoFiltro ===
          "SALON_PRESIDENTE"
        ) {
          coincideLugar =
            reserva.lugar ===
            "SALON_PRESIDENTE";
        }

        if (
          tipoFiltro ===
          "SALON_PIÑATA"
        ) {
          coincideLugar =
            reserva.lugar ===
            "SALON_PIÑATA";
        }

        if (tipoFiltro === "PALAPA") {
          coincideLugar =
            reserva.tipo === "PALAPA";
        }

        const textoSocio =
          socioFiltro.trim().toLowerCase();

        if (!textoSocio) {
          return coincideLugar;
        }

        const nombre =
          reserva.user?.name
            ?.toLowerCase() ?? "";

        const accion =
          reserva.user?.accionNumber
            ?.toLowerCase() ?? "";

        const coincideSocio =
          nombre.includes(textoSocio) ||
          accion.includes(textoSocio);

        return (
          coincideLugar &&
          coincideSocio
        );
      }
    );
  }, [
    reservasParaMostrar,
    tipoFiltro,
    socioFiltro,
  ]);

  const eventos = useMemo<EventoCalendario[]>(
    () => {
      return crearEventosCalendario(
        reservasFiltradas,
        bloqueos
      );
    },
    [
      reservasFiltradas,
      bloqueos,
    ]
  );

  const disponibilidadModal =
    useMemo<DisponibilidadModal | null>(() => {
      if (!fechaSeleccionada) {
        return null;
      }

      const reservasDelTipo =
        reservasVigentes.filter(
          (reserva) => {
            return (
              reserva.fecha
                .toString()
                .slice(0, 10) ===
                fechaSeleccionada &&
              reserva.tipo === tipoModal
            );
          }
        );

      const bloqueo =
        bloqueos.find((item) => {
          return (
            item.fecha
              .toString()
              .slice(0, 10) ===
              fechaSeleccionada &&
            item.area === tipoModal &&
            item.activo !== false
          );
        });

      if (tipoModal === "PALAPA") {
        const limite = 5;

        const ocupados =
          reservasDelTipo.length;

        const restantes = Math.max(
          0,
          limite - ocupados
        );

        return {
          disponible:
            !bloqueo &&
            restantes > 0,
          bloqueado: Boolean(bloqueo),
          motivo: bloqueo?.motivo,
          ocupados,
          restantes,
          limite,
        };
      }

      const limite = 2;

      const ocupados =
        reservasDelTipo.length;

      const restantes = Math.max(
        0,
        limite - ocupados
      );

      return {
        disponible:
          !bloqueo &&
          restantes > 0,
        bloqueado: Boolean(bloqueo),
        motivo: bloqueo?.motivo,
        ocupados,
        restantes,
        limite,
      };
    }, [
      fechaSeleccionada,
      tipoModal,
      reservasVigentes,
      bloqueos,
    ]);

  function seleccionarMes(fecha: Date) {
    setMesSeleccionado(fecha);
    setAñoSeleccionado(
      fecha.getFullYear()
    );

    setTooltip((actual) => ({
      ...actual,
      visible: false,
    }));
  }

  function cambiarAño(año: number) {
    setAñoSeleccionado(año);
    setMesSeleccionado(null);
  }

  function regresarAnual() {
    setMesSeleccionado(null);

    setTooltip((actual) => ({
      ...actual,
      visible: false,
    }));
  }

  function obtenerReservaDelTipo(
    fecha: string,
    tipo: TipoReserva
  ) {
    return (
      reservasParaMostrar.find(
        (reserva) => {
          return (
            reserva.fecha
              .toString()
              .slice(0, 10) === fecha &&
            reserva.tipo === tipo
          );
        }
      ) ?? null
    );
  }

  function obtenerBloqueoDelTipo(
    fecha: string,
    tipo: TipoReserva
  ) {
    return (
      bloqueos.find((bloqueo) => {
        return (
          bloqueo.fecha
            .toString()
            .slice(0, 10) === fecha &&
          bloqueo.area === tipo &&
          bloqueo.activo !== false
        );
      }) ?? null
    );
  }

  function abrirFecha(fecha: string) {
    if (!fechaPermiteAcciones(fecha)) {
      return;
    }

    const reservasDelDia =
      reservasParaMostrar.filter(
        (reserva) => {
          return (
            reserva.fecha
              .toString()
              .slice(0, 10) === fecha
          );
        }
      );

    let tipoInicial: TipoReserva =
      "PALAPA";

    if (
      tipoFiltro ===
      "SALON_PRESIDENTE"
    ) {
      tipoInicial = "SALON";
    } else if (
      tipoFiltro ===
      "SALON_PIÑATA"
    ) {
      tipoInicial = "SALON";
    } else if (
      tipoFiltro === "PALAPA"
    ) {
      tipoInicial = "PALAPA";
    } else if (
      reservasDelDia.length > 0
    ) {
      tipoInicial =
        reservasDelDia[0].tipo;
    }

    const reservaDelTipo =
      obtenerReservaDelTipo(
        fecha,
        tipoInicial
      );

    const bloqueoDelTipo =
      obtenerBloqueoDelTipo(
        fecha,
        tipoInicial
      );

    setFechaSeleccionada(fecha);
    setTipoModal(tipoInicial);

    setReservaSeleccionada(
      reservaDelTipo
    );

    setBloqueoSeleccionado(
      bloqueoDelTipo
    );

    setModalAbierto(true);

    setTooltip((actual) => ({
      ...actual,
      visible: false,
    }));

    onSeleccionarFecha?.(fecha);
  }

  function cambiarTipoModal(
    tipo: TipoReserva
  ) {
    if (!fechaSeleccionada) {
      setTipoModal(tipo);
      return;
    }

    const reserva =
      obtenerReservaDelTipo(
        fechaSeleccionada,
        tipo
      );

    const bloqueo =
      obtenerBloqueoDelTipo(
        fechaSeleccionada,
        tipo
      );

    setTipoModal(tipo);
    setReservaSeleccionada(reserva);
    setBloqueoSeleccionado(bloqueo);
  }

  function handleDateClick(info: {
    dateStr: string;
  }) {
    abrirFecha(info.dateStr);
  }

  function handleEventClick(info: {
    event: {
      startStr: string;
      extendedProps: {
        reserva?: ReservaCalendario;
        bloqueo?: BloqueoCalendario;
      };
    };
  }) {
    const reserva =
      info.event.extendedProps.reserva;

    const bloqueo =
      info.event.extendedProps.bloqueo;

    const fecha =
      info.event.startStr.slice(0, 10);

    if (!fechaPermiteAcciones(fecha)) {
      return;
    }

    let tipo: TipoReserva = "PALAPA";

    if (reserva) {
      tipo = reserva.tipo;
    } else if (bloqueo) {
      tipo = bloqueo.area;
    }

    const reservaDelTipo =
      obtenerReservaDelTipo(
        fecha,
        tipo
      );

    const bloqueoDelTipo =
      obtenerBloqueoDelTipo(
        fecha,
        tipo
      );

    setFechaSeleccionada(fecha);
    setTipoModal(tipo);

    setReservaSeleccionada(
      reservaDelTipo
    );

    setBloqueoSeleccionado(
      bloqueoDelTipo
    );

    setModalAbierto(true);

    setTooltip((actual) => ({
      ...actual,
      visible: false,
    }));

    onSeleccionarFecha?.(fecha);
  }

  function obtenerDetallesDia(
    fecha: string
  ): {
    titulo: string;
    detalles: string[];
  } {
    const reservasDelDia =
      reservasParaMostrar.filter(
        (reserva) =>
          reserva.fecha
            .toString()
            .slice(0, 10) === fecha
      );

    const bloqueosDelDia =
      bloqueos.filter(
        (bloqueo) =>
          bloqueo.fecha
            .toString()
            .slice(0, 10) === fecha &&
          bloqueo.activo !== false
      );

    const detalles: string[] = [];

    reservasDelDia.forEach(
      (reserva) => {
        const nombre =
          reserva.user?.name ??
          "Socio";

        const accion =
          reserva.user?.accionNumber;

        const socioTexto = accion
          ? `${nombre} · Acción ${accion}`
          : nombre;

        detalles.push(
          `${obtenerNombreLugar(
            reserva
          )} · ${socioTexto} · ${obtenerTextoHorario(
            reserva.horario
          )}`
        );
      }
    );

    bloqueosDelDia.forEach(
      (bloqueo) => {
        const area =
          bloqueo.area === "SALON"
            ? "Salones"
            : "Palapas";

        const motivo =
          bloqueo.motivo
            ? ` · ${bloqueo.motivo}`
            : "";

        detalles.push(
          `Bloqueo · ${area}${motivo}`
        );
      }
    );

    return {
      titulo:
        formatearFechaTooltip(fecha),
      detalles,
    };
  }

  function mostrarTooltip(
    element: HTMLElement,
    titulo: string,
    detalles: string[]
  ) {
    const rect =
      element.getBoundingClientRect();

    let x =
      rect.left + rect.width / 2;

    let y = rect.bottom + 8;

    const anchoTooltip = 320;

    if (
      x + anchoTooltip / 2 >
      window.innerWidth - 12
    ) {
      x =
        window.innerWidth -
        anchoTooltip / 2 -
        12;
    }

    if (
      x - anchoTooltip / 2 <
      12
    ) {
      x =
        anchoTooltip / 2 +
        12;
    }

    if (
      y + 180 >
      window.innerHeight
    ) {
      y = rect.top - 8;
    }

    setTooltip({
      visible: true,
      x,
      y,
      titulo,
      detalles,
    });
  }

  function handleDayCellDidMount(
    info: {
      date: Date;
      el: HTMLElement;
    }
  ) {
    const fecha = [
      info.date.getFullYear(),
      String(
        info.date.getMonth() + 1
      ).padStart(2, "0"),
      String(
        info.date.getDate()
      ).padStart(2, "0"),
    ].join("-");

    const mostrar = () => {
      const resumen =
        obtenerDetallesDia(fecha);

      mostrarTooltip(
        info.el,
        resumen.titulo,
        resumen.detalles
      );
    };

    const ocultar = () => {
      setTooltip((actual) => ({
        ...actual,
        visible: false,
      }));
    };

    info.el.addEventListener(
      "mouseenter",
      mostrar
    );

    info.el.addEventListener(
      "mouseleave",
      ocultar
    );

    info.el.dataset.tooltipFecha = fecha;
  }

  function handleDayCellMouseLeave() {
    setTooltip((actual) => ({
      ...actual,
      visible: false,
    }));
  }

  function handleEventMount(
    info: EventMountArg
  ) {
    const reserva =
      info.event.extendedProps
        ?.reserva as
        | ReservaCalendario
        | undefined;

    if (!reserva) {
      return;
    }

    const nombre =
      reserva.user?.name ?? "Socio";

    const accion =
      reserva.user?.accionNumber;

    const horario =
      obtenerTextoHorario(
        reserva.horario
      );

    const detalles = [
      `${obtenerNombreLugar(
        reserva
      )}`,
      nombre,
      accion
        ? `Acción: ${accion}`
        : null,
      `Horario: ${horario}`,
    ].filter(
      (
        dato
      ): dato is string =>
        dato !== null
    );

    info.el.removeAttribute(
      "title"
    );

    info.el.addEventListener(
      "mouseenter",
      () => {
        mostrarTooltip(
          info.el,
          formatearFechaTooltip(
            reserva.fecha
              .toString()
              .slice(0, 10)
          ),
          detalles
        );
      }
    );

    info.el.addEventListener(
      "mouseleave",
      () => {
        setTooltip((actual) => ({
          ...actual,
          visible: false,
        }));
      }
    );
  }

  async function handleEliminarReserva(
    reserva: ReservaCalendario
  ) {
    if (!onEliminarReserva) {
      return;
    }

    if (
      !fechaPermiteAcciones(
        reserva.fecha
          .toString()
          .slice(0, 10)
      )
    ) {
      return;
    }

    await onEliminarReserva(
      reserva
    );

    cerrarModal();
  }

  function handleCrearReserva() {
    if (!fechaSeleccionada) {
      return;
    }

    if (
      !fechaPermiteAcciones(
        fechaSeleccionada
      )
    ) {
      return;
    }

    setModalAbierto(false);

    onCrearReserva?.(
      fechaSeleccionada,
      tipoModal
    );
  }

  function handleBloquear() {
    if (!fechaSeleccionada) {
      return;
    }

    if (
      !fechaPermiteAcciones(
        fechaSeleccionada
      )
    ) {
      return;
    }

    onBloquear?.(
      fechaSeleccionada,
      tipoModal
    );
  }

  function cerrarModal() {
    setModalAbierto(false);
    setFechaSeleccionada(undefined);
    setTipoModal("PALAPA");
    setReservaSeleccionada(null);
    setBloqueoSeleccionado(null);
  }

  return (
    <div className="space-y-6">
      <CalendarioFiltros
        tipo={tipoFiltro}
        socio={socioFiltro}
        onTipoChange={setTipoFiltro}
        onSocioChange={setSocioFiltro}
      />

      {esAdmin && (
        <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
          <div>
            <p className="text-sm font-semibold text-gray-800">
              Historial de reservas
            </p>

            <p className="mt-0.5 text-xs text-gray-500">
              Mostrar reservas cuya fecha y
              horario ya finalizaron.
            </p>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={mostrarHistorial}
              onChange={(event) =>
                setMostrarHistorial(
                  event.target.checked
                )
              }
              className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
            />

            <span>
              Mostrar historial
            </span>
          </label>
        </div>
      )}

      {!mesSeleccionado && (
        <CalendarioAnual
          año={añoSeleccionado}
          reservas={reservasFiltradas}
          bloqueos={bloqueos}
          onSeleccionarMes={
            seleccionarMes
          }
          onCambiarAño={cambiarAño}
        />
      )}

      {mesSeleccionado && (
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-gray-200 bg-white px-4 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />

                <h2 className="text-xl font-semibold text-gray-800">
                  Calendario mensual
                </h2>
              </div>

              <p className="mt-1 text-sm text-gray-500">
                Consulta las reservas y
                disponibilidad del club.
              </p>
            </div>

            <button
              type="button"
              onClick={regresarAnual}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              ← Ver año completo
            </button>
          </div>

          <div className="calendario-mensual relative p-3 sm:p-5 lg:p-6">
            <FullCalendar
              plugins={[
                dayGridPlugin,
                interactionPlugin,
              ]}
              initialView="dayGridMonth"
              initialDate={mesSeleccionado}
              locale="es"
              firstDay={1}
              height="auto"
              fixedWeekCount={false}
              showNonCurrentDates
              dayMaxEvents={4}
              events={eventos}
              dateClick={handleDateClick}
              eventClick={handleEventClick}
              eventDidMount={
                handleEventMount
              }
              dayCellDidMount={
                handleDayCellDidMount
              }
              eventDisplay="block"
              dayHeaderFormat={{
                weekday: "short",
              }}
              headerToolbar={{
                left: "prev,next today",
                center: "title",
                right: "",
              }}
              buttonText={{
                today: "Hoy",
              }}
            />

            {tooltip.visible && (
              <div
                className="pointer-events-none fixed z-[9999] w-80 max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-xl border border-gray-200 bg-gray-900 px-4 py-3 text-left text-sm text-white shadow-2xl"
                style={{
                  left: tooltip.x,
                  top: tooltip.y,
                }}
              >
                <div className="font-semibold capitalize">
                  {tooltip.titulo}
                </div>

                {tooltip.detalles.length === 0 ? (
                  <div className="mt-1 text-gray-300">
                    Sin reservas ni bloqueos.
                  </div>
                ) : (
                  <div className="mt-2 space-y-1">
                    {tooltip.detalles.map(
                      (
                        detalle,
                        indice
                      ) => (
                        <div
                          key={`${detalle}-${indice}`}
                          className="leading-5 text-gray-200"
                        >
                          {detalle}
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-gray-200 bg-gray-50 px-4 py-4 text-sm text-gray-600 sm:px-6">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-blue-600" />
              <span>Salones</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-emerald-500" />
              <span>Palapas</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-red-600" />
              <span>Bloqueos</span>
            </div>
          </div>
        </section>
      )}

      <CalendarioModal
        abierto={modalAbierto}
        fecha={fechaSeleccionada}
        tipo={tipoModal}
        reserva={reservaSeleccionada}
        bloqueo={bloqueoSeleccionado}
        disponibilidad={
          disponibilidadModal
        }
        esAdmin={esAdmin}
        onCerrar={cerrarModal}
        onTipoChange={cambiarTipoModal}
        onCrearReserva={
          handleCrearReserva
        }
        onEditarReserva={
          onEditarReserva
        }
        onEliminarReserva={
          handleEliminarReserva
        }
        onBloquear={
          handleBloquear
        }
        onDesbloquear={
          onDesbloquear
        }
      />
    </div>
  );
}