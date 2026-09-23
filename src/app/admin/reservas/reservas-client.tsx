"use client";

import { useMemo, useState } from "react";

import ReservaModal from "@/components/reservas/ReservaModal";

import { useRouter } from "next/navigation";

import { formatHorario } from "@/lib/utils";

type Reserva = {
  id: string;
  userId: string;
  lugar: string;
  tipo: "SALON" | "PALAPA";
  horario:
    | "OCHO_UNA"
    | "NUEVE_DOS"
    | "CUATRO_NUEVE"
    | "CINCO_DIEZ";
  fecha: Date | string;
  user?: {
    id: string;
    name: string;
    accionNumber?: string;
  };
};

type Props = {
  reservas: Reserva[];
};

function formatLugar(lugar: string) {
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

function formatFecha(fecha: Date | string) {
  const date =
    fecha instanceof Date
      ? new Date(fecha)
      : new Date(fecha);

  if (isNaN(date.getTime())) {
    return "Fecha inválida";
  }

  const dias = [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
  ];

  const meses = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ];

  return `${dias[date.getDay()]} ${date.getDate()} de ${
    meses[date.getMonth()]
  } de ${date.getFullYear()}`;
}

/**
 * Convierte una fecha a YYYY-MM-DD
 * para poder compararla correctamente
 * con los filtros de fecha.
 */
function getFechaInput(fecha: Date | string) {
  const date =
    fecha instanceof Date
      ? new Date(fecha)
      : new Date(fecha);

  if (isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1,
  ).padStart(2, "0");

  const day = String(
    date.getDate(),
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/**
 * Obtiene el estado de la reserva
 * comparando únicamente la fecha.
 */
function getEstadoReserva(
  fecha: Date | string,
) {
  const date =
    fecha instanceof Date
      ? new Date(fecha)
      : new Date(fecha);

  if (isNaN(date.getTime())) {
    return {
      label: "Fecha inválida",
      value: "INVALIDA",
      className:
        "bg-gray-100 text-gray-600",
    };
  }

  date.setHours(0, 0, 0, 0);

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const fechaReserva = date.getTime();
  const fechaHoy = hoy.getTime();

  if (fechaReserva < fechaHoy) {
    return {
      label: "Finalizada",
      value: "FINALIZADA",
      className:
        "bg-gray-100 text-gray-600",
    };
  }

  if (fechaReserva === fechaHoy) {
    return {
      label: "Hoy",
      value: "HOY",
      className:
        "bg-blue-100 text-blue-700",
    };
  }

  return {
    label: "Activa",
    value: "ACTIVA",
    className:
      "bg-emerald-100 text-emerald-700",
  };
}

export default function ReservasClient({
  reservas,
}: Props) {
  const [open, setOpen] = useState(false);

  const [reservaEditando, setReservaEditando] =
    useState<Reserva | null>(null);

  const [loadingDelete, setLoadingDelete] =
    useState<string | null>(null);

  // ================================
  // FILTROS
  // ================================

  const [busqueda, setBusqueda] =
    useState("");

  const [filtroLugar, setFiltroLugar] =
    useState("TODOS");

  const [filtroFechaDesde, setFiltroFechaDesde] =
    useState("");

  const [filtroFechaHasta, setFiltroFechaHasta] =
    useState("");

  const [filtroHorario, setFiltroHorario] =
    useState("TODOS");

  const [filtroEstado, setFiltroEstado] =
    useState("TODOS");

  const router = useRouter();

  // ================================
  // NUEVA RESERVA
  // ================================

  const handleNuevaReserva = () => {
    setReservaEditando(null);
    setOpen(true);
  };

  // ================================
  // EDITAR
  // ================================

  const handleEditar = (
    reserva: Reserva,
  ) => {
    setReservaEditando(reserva);
    setOpen(true);
  };

  // ================================
  // CERRAR MODAL
  // ================================

  const handleCloseModal = () => {
    setOpen(false);
    setReservaEditando(null);
  };

  // ================================
  // ELIMINAR
  // ================================

  const handleDelete = async (
    id: string,
  ) => {
    const confirmDelete = confirm(
      "¿Eliminar esta reserva?",
    );

    if (!confirmDelete) return;

    try {
      setLoadingDelete(id);

      const res = await fetch(
        `/api/reservas?id=${id}`,
        {
          method: "DELETE",
        },
      );

      const data = await res.json();

      if (!res.ok) {
        alert(
          data.error ||
            "Error al eliminar",
        );
        return;
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Error de conexión");
    } finally {
      setLoadingDelete(null);
    }
  };

  // ================================
  // LIMPIAR FILTROS
  // ================================

  const handleLimpiarFiltros = () => {
    setBusqueda("");
    setFiltroLugar("TODOS");
    setFiltroFechaDesde("");
    setFiltroFechaHasta("");
    setFiltroHorario("TODOS");
    setFiltroEstado("TODOS");
  };

  // ================================
  // RESERVAS FILTRADAS
  // ================================

  const reservasFiltradas = useMemo(() => {
    const textoBusqueda =
      busqueda
        .trim()
        .toLowerCase();

    return reservas.filter(
      (reserva) => {
        // ----------------------------
        // BUSCAR SOCIO
        // ----------------------------

        const nombreSocio =
          reserva.user?.name
            ?.toLowerCase() || "";

        const numeroAccion =
          reserva.user?.accionNumber
            ?.toLowerCase() || "";

        const coincideBusqueda =
          textoBusqueda === "" ||
          nombreSocio.includes(
            textoBusqueda,
          ) ||
          numeroAccion.includes(
            textoBusqueda,
          );

        if (!coincideBusqueda) {
          return false;
        }

        // ----------------------------
        // FILTRO POR LUGAR
        // ----------------------------

        const coincideLugar =
          filtroLugar === "TODOS" ||
          reserva.lugar === filtroLugar;

        if (!coincideLugar) {
          return false;
        }

        // ----------------------------
        // FILTRO POR RANGO DE FECHA
        // ----------------------------

        const fechaReserva =
          getFechaInput(
            reserva.fecha,
          );

        if (
          filtroFechaDesde !== "" &&
          fechaReserva < filtroFechaDesde
        ) {
          return false;
        }

        if (
          filtroFechaHasta !== "" &&
          fechaReserva > filtroFechaHasta
        ) {
          return false;
        }

        // ----------------------------
        // FILTRO POR HORARIO
        // ----------------------------

        const coincideHorario =
          filtroHorario === "TODOS" ||
          reserva.horario === filtroHorario;

        if (!coincideHorario) {
          return false;
        }

        // ----------------------------
        // FILTRO POR ESTADO
        // ----------------------------

        const estado =
          getEstadoReserva(
            reserva.fecha,
          );

        const coincideEstado =
          filtroEstado === "TODOS" ||
          estado.value === filtroEstado;

        if (!coincideEstado) {
          return false;
        }

        return true;
      },
    );
  }, [
    reservas,
    busqueda,
    filtroLugar,
    filtroFechaDesde,
    filtroFechaHasta,
    filtroHorario,
    filtroEstado,
  ]);

  return (
    <div>
      {/* ================================= */}
      {/* ENCABEZADO */}
      {/* ================================= */}

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-800">
            Reservas
          </h1>

          <p className="text-gray-600 mt-2">
            Administración de salones y palapas
          </p>
        </div>

        <button
          onClick={handleNuevaReserva}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-2xl font-semibold transition"
        >
          Nueva Reserva
        </button>
      </div>

      {/* ================================= */}
      {/* FILTROS */}
      {/* ================================= */}

      <div className="bg-white rounded-3xl shadow-md p-6 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              Buscar y filtrar
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Encuentra rápidamente una reserva
            </p>
          </div>

          <button
            onClick={
              handleLimpiarFiltros
            }
            className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 transition font-medium"
          >
            Limpiar filtros
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {/* ================================= */}
          {/* BUSCAR SOCIO */}
          {/* ================================= */}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Buscar socio
            </label>

            <input
              type="text"
              value={busqueda}
              onChange={(e) =>
                setBusqueda(
                  e.target.value,
                )
              }
              placeholder="Nombre o No. de acción"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          {/* ================================= */}
          {/* LUGAR */}
          {/* ================================= */}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Lugar
            </label>

            <select
              value={filtroLugar}
              onChange={(e) =>
                setFiltroLugar(
                  e.target.value,
                )
              }
              className="w-full rounded-xl border border-gray-300 px-4 py-3 bg-white outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="TODOS">
                Todos los lugares
              </option>

              <option value="SALON_PRESIDENTE">
                Salón Presidente
              </option>

              <option value="SALON_PIÑATA">
                Salón Piñata
              </option>

              <option value="PALAPA">
                Palapa
              </option>
            </select>
          </div>

          {/* ================================= */}
          {/* FECHA DESDE */}
          {/* ================================= */}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Desde
            </label>

            <input
              type="date"
              value={filtroFechaDesde}
              onChange={(e) =>
                setFiltroFechaDesde(
                  e.target.value,
                )
              }
              className="w-full rounded-xl border border-gray-300 px-4 py-3 bg-white outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          {/* ================================= */}
          {/* FECHA HASTA */}
          {/* ================================= */}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Hasta
            </label>

            <input
              type="date"
              value={filtroFechaHasta}
              min={filtroFechaDesde || undefined}
              onChange={(e) =>
                setFiltroFechaHasta(
                  e.target.value,
                )
              }
              className="w-full rounded-xl border border-gray-300 px-4 py-3 bg-white outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>

          {/* ================================= */}
          {/* HORARIO */}
          {/* ================================= */}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Horario
            </label>

            <select
              value={filtroHorario}
              onChange={(e) =>
                setFiltroHorario(
                  e.target.value,
                )
              }
              className="w-full rounded-xl border border-gray-300 px-4 py-3 bg-white outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="TODOS">
                Todos los horarios
              </option>

              <option value="OCHO_UNA">
                8 PM - 1 AM
              </option>

              <option value="NUEVE_DOS">
                9 PM - 2 AM
              </option>

              <option value="CUATRO_NUEVE">
                4 PM - 9 PM
              </option>

              <option value="CINCO_DIEZ">
                5 PM - 10 PM
              </option>
            </select>
          </div>

          {/* ================================= */}
          {/* ESTADO */}
          {/* ================================= */}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Estado
            </label>

            <select
              value={filtroEstado}
              onChange={(e) =>
                setFiltroEstado(
                  e.target.value,
                )
              }
              className="w-full rounded-xl border border-gray-300 px-4 py-3 bg-white outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
            >
              <option value="TODOS">
                Todos los estados
              </option>

              <option value="ACTIVA">
                Activas
              </option>

              <option value="HOY">
                Hoy
              </option>

              <option value="FINALIZADA">
                Finalizadas
              </option>
            </select>
          </div>
        </div>

        {/* ================================= */}
        {/* CONTADOR */}
        {/* ================================= */}

        <div className="mt-5 pt-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <p className="text-sm text-gray-600">
            Mostrando{" "}
            <span className="font-bold text-gray-800">
              {reservasFiltradas.length}
            </span>{" "}
            de{" "}
            <span className="font-bold text-gray-800">
              {reservas.length}
            </span>{" "}
            reservas
          </p>

          {(busqueda ||
            filtroLugar !== "TODOS" ||
            filtroFechaDesde ||
            filtroFechaHasta ||
            filtroHorario !== "TODOS" ||
            filtroEstado !== "TODOS") && (
            <p className="text-sm text-emerald-600 font-medium">
              Filtros activos
            </p>
          )}
        </div>
      </div>

      {/* ================================= */}
      {/* TABLA */}
      {/* ================================= */}

      <div className="bg-white rounded-3xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-100">
              <tr>
                <th className="text-left p-5">
                  Socio
                </th>

                <th className="text-left p-5">
                  Lugar
                </th>

                <th className="text-left p-5">
                  Horario
                </th>

                <th className="text-left p-5">
                  Fecha
                </th>

                <th className="text-left p-5">
                  Estado
                </th>

                <th className="text-left p-5">
                  Acciones
                </th>
              </tr>
            </thead>

            <tbody>
              {reservasFiltradas.length ===
              0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-center p-10"
                  >
                    <div className="text-gray-500">
                      <p className="font-semibold text-lg">
                        No se encontraron reservas
                      </p>

                      <p className="text-sm mt-1">
                        Intenta cambiar los filtros
                        de búsqueda.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                reservasFiltradas.map(
                  (reserva) => {
                    const estado =
                      getEstadoReserva(
                        reserva.fecha,
                      );

                    return (
                      <tr
                        key={reserva.id}
                        className="border-t hover:bg-gray-50"
                      >
                        {/* SOCIO */}
                        <td className="p-5">
                          <div>
                            <p className="font-medium text-gray-800">
                              {reserva.user
                                ?.name ||
                                "Sin socio"}
                            </p>

                            {reserva.user
                              ?.accionNumber && (
                              <p className="text-sm text-gray-500 mt-1">
                                Acción:{" "}
                                {
                                  reserva
                                    .user
                                    .accionNumber
                                }
                              </p>
                            )}
                          </div>
                        </td>

                        {/* LUGAR */}
                        <td className="p-5 font-semibold">
                          {formatLugar(
                            reserva.lugar,
                          )}
                        </td>

                        {/* HORARIO */}
                        <td className="p-5">
                          {formatHorario(
                            reserva.horario,
                          )}
                        </td>

                        {/* FECHA */}
                        <td className="p-5 whitespace-nowrap">
                          {formatFecha(
                            reserva.fecha,
                          )}
                        </td>

                        {/* ESTADO */}
                        <td className="p-5">
                          <span
                            className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold ${estado.className}`}
                          >
                            {estado.label}
                          </span>
                        </td>

                        {/* ACCIONES */}
                        <td className="p-5">
                          <div className="flex gap-2">
                            <button
                              onClick={() =>
                                handleEditar(
                                  reserva,
                                )
                              }
                              className="px-3 py-2 rounded-xl bg-blue-100 text-blue-700 hover:bg-blue-200 transition"
                            >
                              Editar
                            </button>

                            <button
                              onClick={() =>
                                handleDelete(
                                  reserva.id,
                                )
                              }
                              disabled={
                                loadingDelete ===
                                reserva.id
                              }
                              className="px-3 py-2 rounded-xl bg-red-100 text-red-700 hover:bg-red-200 transition disabled:opacity-50"
                            >
                              {loadingDelete ===
                              reserva.id
                                ? "Eliminando..."
                                : "Eliminar"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  },
                )
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ================================= */}
      {/* MODAL DE RESERVA */}
      {/* ================================= */}

      <ReservaModal
        isOpen={open}
        onClose={
          handleCloseModal
        }
        onSuccess={() => {
          handleCloseModal();
          router.refresh();
        }}
        reserva={
          reservaEditando
        }
      />
    </div>
  );
}