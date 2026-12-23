"use client";

import { useEffect, useState } from "react";

import Calendario from "@/components/calendario/calendario";
import CalendarioReservaModal from "@/components/calendario/ReservaCalendarioModal";
import ReservaModal from "@/components/reservas/ReservaModal";

import type {
  BloqueoCalendario,
  ReservaCalendario,
  TipoReserva,
} from "@/components/calendario/calendario.types";

type ReservaApi = {
  id: string;
  fecha: string;
  lugar: string;
  tipo: TipoReserva;
  horario: string;
  userId?: string;
  user?: {
    id?: string;
    name: string;
    accionNumber?: string;
  };
};

type BloqueoApi = {
  id: string;
  fecha: string;
  area: TipoReserva;
  motivo?: string;
  activo?: boolean;
};

type CalendarResponse = {
  reservas: ReservaApi[];
  bloqueos: BloqueoApi[];
};

type HorarioReserva =
  | "OCHO_UNA"
  | "NUEVE_DOS"
  | "CUATRO_NUEVE"
  | "CINCO_DIEZ";

type ReservaParaEditar = Omit<
  ReservaCalendario,
  "userId" | "horario" | "user"
> & {
  userId: string;
  horario: HorarioReserva;
  user?: {
    id: string;
    name: string;
    accionNumber?: string;
  };
};

export default function AdminCalendarioPage() {
  const [reservas, setReservas] = useState<
    ReservaCalendario[]
  >([]);

  const [bloqueos, setBloqueos] = useState<
    BloqueoCalendario[]
  >([]);

  const [selectedDate, setSelectedDate] = useState<
    string | null
  >(null);

  const [tipoReservaNueva, setTipoReservaNueva] =
    useState<TipoReserva>("PALAPA");

  const [showReservaModal, setShowReservaModal] =
    useState(false);

  const [
    showReservaCalendarioModal,
    setShowReservaCalendarioModal,
  ] = useState(false);

  const [reservaParaEditar, setReservaParaEditar] =
    useState<ReservaParaEditar | null>(null);

  const [loading, setLoading] = useState(true);

  async function cargarCalendario() {
    const response = await fetch(
      "/api/admin/calendario",
      {
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error(
        "No se pudo cargar el calendario."
      );
    }

    const data =
      (await response.json()) as CalendarResponse;

      console.log(
  "PRIMERA RESERVA RECIBIDA:",
  data.reservas[0]
);
    const reservasCalendario: ReservaCalendario[] =
      data.reservas.map((reserva) => ({
        id: reserva.id,
        fecha: reserva.fecha,
        lugar: reserva.lugar,
        tipo: reserva.tipo,
        horario: reserva.horario,
        userId: reserva.userId,
        user: reserva.user
          ? {
              id:
                reserva.user.id ??
                reserva.userId ??
                "",
              name: reserva.user.name,
              accionNumber:
                reserva.user.accionNumber,
            }
          : undefined,
      }));

    const bloqueosCalendario: BloqueoCalendario[] =
      data.bloqueos.map((bloqueo) => ({
        id: bloqueo.id,
        fecha: bloqueo.fecha,
        area: bloqueo.area,
        motivo: bloqueo.motivo,
        activo: bloqueo.activo,
      }));

    return {
      reservas: reservasCalendario,
      bloqueos: bloqueosCalendario,
    };
  }

  useEffect(() => {
    let activo = true;

    async function inicializarCalendario() {
      try {
        const data = await cargarCalendario();

        if (!activo) {
          return;
        }

        setReservas(data.reservas);
        console.log(
  "TOTAL RESERVAS:",
  data.reservas.length,
  "RESERVAS POR MES:",
  data.reservas.map((r) => ({
    fecha: r.fecha,
    lugar: r.lugar,
  }))
);
        setBloqueos(data.bloqueos);
      } catch (error) {
        if (!activo) {
          return;
        }

        console.error(
          "Error cargando calendario:",
          error
        );
      } finally {
        if (activo) {
          setLoading(false);
        }
      }
    }

    inicializarCalendario();

    return () => {
      activo = false;
    };
  }, []);

  async function fetchCalendar() {
    try {
      setLoading(true);

      const data = await cargarCalendario();

      setReservas(data.reservas);
      console.log(
  "TOTAL RESERVAS:",
  data.reservas.length,
  "RESERVAS POR MES:",
  data.reservas.map((r) => ({
    fecha: r.fecha,
    lugar: r.lugar,
  }))
);
      setBloqueos(data.bloqueos);
    } catch (error) {
      console.error(
        "Error cargando calendario:",
        error
      );
    } finally {
      setLoading(false);
    }
  }

  function seleccionarFecha(fecha: string) {
    setSelectedDate(fecha);
  }

  function crearReserva(
    fecha: string,
    tipo: TipoReserva
  ) {
    setSelectedDate(fecha);
    setTipoReservaNueva(tipo);
    setShowReservaCalendarioModal(true);
  }

  function editarReserva(
    reserva: ReservaCalendario
  ) {
    if (!reserva.userId) {
      window.alert(
        "No se puede editar esta reserva porque no tiene un socio asociado."
      );
      return;
    }

    const horariosValidos: HorarioReserva[] = [
      "OCHO_UNA",
      "NUEVE_DOS",
      "CUATRO_NUEVE",
      "CINCO_DIEZ",
    ];

    if (
      !horariosValidos.includes(
        reserva.horario as HorarioReserva
      )
    ) {
      window.alert(
        "No se puede editar esta reserva porque tiene un horario inválido."
      );
      return;
    }

    const reservaEditable: ReservaParaEditar = {
      ...reserva,
      userId: reserva.userId,
      horario:
        reserva.horario as HorarioReserva,
      user: reserva.user
        ? {
            id:
              reserva.user.id ??
              reserva.userId,
            name: reserva.user.name,
            accionNumber:
              reserva.user.accionNumber,
          }
        : undefined,
    };

    setSelectedDate(
      reserva.fecha.toString().slice(0, 10)
    );

    setReservaParaEditar(
      reservaEditable
    );

    setShowReservaModal(true);
  }

  async function eliminarReserva(
    reserva: ReservaCalendario
  ) {
    const confirmar = window.confirm(
      `¿Deseas eliminar la reserva de ${
        reserva.user?.name ?? "este socio"
      }?`
    );

    if (!confirmar) {
      return;
    }

    try {
      const response = await fetch(
        `/api/reservas?id=${encodeURIComponent(
          reserva.id
        )}`,
        {
          method: "DELETE",
        }
      );

      const data = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error ??
            "No se pudo eliminar la reserva."
        );
      }

      setShowReservaModal(false);
      setShowReservaCalendarioModal(false);
      setReservaParaEditar(null);

      await fetchCalendar();
    } catch (error) {
      console.error(
        "Error eliminando reserva:",
        error
      );

      window.alert(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar la reserva."
      );
    }
  }

  async function bloquearFecha(
    fecha: string,
    tipo: TipoReserva
  ) {
    const nombreArea =
      tipo === "SALON"
        ? "los salones"
        : "las palapas";

    const confirmar = window.confirm(
      `¿Deseas bloquear ${nombreArea} para el ${fecha}?`
    );

    if (!confirmar) {
      return;
    }

    try {
      const response = await fetch(
        "/api/admin/bloqueos",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            fecha,
            area: tipo,
            motivo:
              "Bloqueado por administración",
          }),
        }
      );

      if (!response.ok) {
        const data = await response
          .json()
          .catch(() => null);

        throw new Error(
          data?.error ??
            "No se pudo bloquear la fecha."
        );
      }

      await fetchCalendar();

      setSelectedDate(fecha);
    } catch (error) {
      console.error(
        "Error bloqueando fecha:",
        error
      );

      window.alert(
        error instanceof Error
          ? error.message
          : "No se pudo bloquear la fecha."
      );
    }
  }

  async function desbloquearFecha(
    bloqueo: BloqueoCalendario
  ) {
    const fecha = bloqueo.fecha
      .toString()
      .slice(0, 10);

    const confirmar = window.confirm(
      `¿Deseas desbloquear esta área para el ${fecha}?`
    );

    if (!confirmar) {
      return;
    }

    try {
      const response = await fetch(
        `/api/admin/bloqueos?id=${bloqueo.id}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const data = await response
          .json()
          .catch(() => null);

        throw new Error(
          data?.error ??
            "No se pudo desbloquear la fecha."
        );
      }

      await fetchCalendar();

      setSelectedDate(fecha);
    } catch (error) {
      console.error(
        "Error desbloqueando fecha:",
        error
      );

      window.alert(
        error instanceof Error
          ? error.message
          : "No se pudo desbloquear la fecha."
      );
    }
  }

  async function handleReservaSuccess() {
    setShowReservaModal(false);
    setShowReservaCalendarioModal(false);
    setReservaParaEditar(null);

    await fetchCalendar();
  }

  function cerrarReservaModal() {
    setShowReservaModal(false);
    setReservaParaEditar(null);
  }

  function cerrarReservaCalendarioModal() {
    setShowReservaCalendarioModal(false);
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">
          Calendario de Reservas
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Administra y consulta las reservas,
          disponibilidad y bloqueos del club.
        </p>
      </div>

      {loading && (
        <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-500">
          Cargando calendario...
        </div>
      )}

      <Calendario
        reservas={reservas}
        bloqueos={bloqueos}
        esAdmin={true}
        onSeleccionarFecha={
          seleccionarFecha
        }
        onCrearReserva={crearReserva}
        onEditarReserva={editarReserva}
        onEliminarReserva={eliminarReserva}
        onBloquear={bloquearFecha}
        onDesbloquear={
          desbloquearFecha
        }
      />

      <ReservaModal
        isOpen={showReservaModal}
        onClose={cerrarReservaModal}
        onSuccess={handleReservaSuccess}
        defaultDate={
          selectedDate ?? undefined
        }
        reserva={reservaParaEditar}
      />

      <CalendarioReservaModal
        key={`${selectedDate ?? ""}-${tipoReservaNueva}`}
        isOpen={
          showReservaCalendarioModal
        }
        onClose={
          cerrarReservaCalendarioModal
        }
        onSuccess={handleReservaSuccess}
        defaultDate={
          selectedDate ?? undefined
        }
        tipoInicial={tipoReservaNueva}
      />
    </div>
  );
}