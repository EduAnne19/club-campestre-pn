"use client";

import { useMemo, useState } from "react";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import interactionPlugin from "@fullcalendar/interaction";

import type {
  BloqueoCalendario,
  CalendarioProps,
  EventoCalendario,
  ReservaCalendario,
  TipoReserva,
} from "./calendario.types";

import CalendarioAnual from "./calendarioAnual";
import CalendarioFiltros from "./calendarioFiltros";
import CalendarioModal from "./calendarioModal";

import { crearEventosCalendario } from "./calendarioEventos";

type CalendarioPropsExtendido = CalendarioProps & {
  onSeleccionarFecha?: (fecha: string) => void;

  onCrearReserva?: (fecha: string) => void;

  onEditarReserva?: (
    reserva: ReservaCalendario
  ) => void;

  onEliminarReserva?: (
    reserva: ReservaCalendario
  ) => void;

  onBloquear?: (fecha: string) => void;

  onDesbloquear?: (
    bloqueo: BloqueoCalendario
  ) => void;
};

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
    useState<TipoReserva | "TODOS">("TODOS");

  const [socioFiltro, setSocioFiltro] =
    useState("");

  const [modalAbierto, setModalAbierto] =
    useState(false);

  const [fechaSeleccionada, setFechaSeleccionada] =
    useState<string | undefined>();

  const [reservaSeleccionada, setReservaSeleccionada] =
    useState<ReservaCalendario | null>(null);

  const [bloqueoSeleccionado, setBloqueoSeleccionado] =
    useState<BloqueoCalendario | null>(null);

  /*
   * FILTROS
   */

  const reservasFiltradas = useMemo(() => {
    return reservas.filter((reserva) => {
      const coincideTipo =
        tipoFiltro === "TODOS" ||
        reserva.tipo === tipoFiltro;

      const textoSocio =
        socioFiltro.trim().toLowerCase();

      if (!textoSocio) {
        return coincideTipo;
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
        coincideTipo &&
        coincideSocio
      );
    });
  }, [
    reservas,
    tipoFiltro,
    socioFiltro,
  ]);

  /*
   * EVENTOS DEL CALENDARIO
   */

  const eventos = useMemo<EventoCalendario[]>(() => {
    return crearEventosCalendario(
      reservasFiltradas,
      bloqueos
    );
  }, [
    reservasFiltradas,
    bloqueos,
  ]);

  /*
   * SELECCIONAR MES
   */

  function seleccionarMes(fecha: Date) {
    setMesSeleccionado(fecha);
    setAñoSeleccionado(
      fecha.getFullYear()
    );
  }

  /*
   * CAMBIAR AÑO
   */

  function cambiarAño(año: number) {
    setAñoSeleccionado(año);

    /*
     * Si estábamos viendo un mes de otro año,
     * regresamos a la vista anual para evitar
     * que el calendario mensual conserve el mes
     * anterior.
     */
    setMesSeleccionado(null);
  }

  /*
   * REGRESAR A LA VISTA ANUAL
   */

  function regresarAnual() {
    setMesSeleccionado(null);
  }

  /*
   * ABRIR FECHA
   */

  function abrirFecha(fecha: string) {
    const reservaDelDia =
      reservasFiltradas.find(
        (reserva) =>
          reserva.fecha
            .toString()
            .slice(0, 10) === fecha
      );

    const bloqueoDelDia =
      bloqueos.find(
        (bloqueo) =>
          bloqueo.fecha
            .toString()
            .slice(0, 10) === fecha &&
          bloqueo.activo !== false
      );

    setFechaSeleccionada(fecha);

    setReservaSeleccionada(
      reservaDelDia ?? null
    );

    setBloqueoSeleccionado(
      bloqueoDelDia ?? null
    );

    setModalAbierto(true);

    onSeleccionarFecha?.(fecha);
  }

  /*
   * CLICK EN UN DÍA
   */

  function handleDateClick(
    info: {
      dateStr: string;
    }
  ) {
    abrirFecha(info.dateStr);
  }

  /*
   * CLICK EN UNA RESERVA O BLOQUEO
   */

  function handleEventClick(
    info: {
      event: {
        startStr: string;
        extendedProps: {
          reserva?: ReservaCalendario;
          bloqueo?: BloqueoCalendario;
        };
      };
    }
  ) {
    const reserva =
      info.event.extendedProps.reserva;

    const bloqueo =
      info.event.extendedProps.bloqueo;

    const fecha =
      info.event.startStr.slice(0, 10);

    setFechaSeleccionada(fecha);

    setReservaSeleccionada(
      reserva ?? null
    );

    setBloqueoSeleccionado(
      bloqueo ?? null
    );

    setModalAbierto(true);

    onSeleccionarFecha?.(fecha);
  }

  /*
   * CERRAR MODAL
   */

  function cerrarModal() {
    setModalAbierto(false);

    setFechaSeleccionada(undefined);

    setReservaSeleccionada(null);

    setBloqueoSeleccionado(null);
  }

  return (
    <div className="space-y-6">
      {/* FILTROS */}

      <CalendarioFiltros
        tipo={tipoFiltro}
        socio={socioFiltro}
        onTipoChange={setTipoFiltro}
        onSocioChange={setSocioFiltro}
      />

      {/* VISTA ANUAL */}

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

      {/* VISTA MENSUAL */}

      {mesSeleccionado && (
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          {/* ENCABEZADO */}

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
              className="
                rounded-lg
                border
                border-gray-300
                bg-white
                px-4
                py-2
                text-sm
                font-medium
                text-gray-700
                transition
                hover:border-emerald-300
                hover:bg-emerald-50
                hover:text-emerald-800
              "
            >
              ← Ver año completo
            </button>
          </div>

          {/* CALENDARIO */}

          <div className="calendario-mensual p-3 sm:p-5 lg:p-6">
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
          </div>

          {/* LEYENDA */}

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

      {/* MODAL */}

      <CalendarioModal
        abierto={modalAbierto}
        fecha={fechaSeleccionada}
        reserva={reservaSeleccionada}
        bloqueo={bloqueoSeleccionado}
        esAdmin={esAdmin}
        onCerrar={cerrarModal}
        onEditarReserva={
          onEditarReserva
        }
        onEliminarReserva={
          onEliminarReserva
        }
        onBloquear={
          onBloquear
        }
        onDesbloquear={
          onDesbloquear
        }
      />
    </div>
  );
}