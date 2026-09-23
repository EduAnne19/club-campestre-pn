"use client";

import { useEffect, useMemo, useState } from "react";
import { RULES } from "@/lib/reservas/rules";

type ReservaDia = {
  id: string;

  tipo: "SALON" | "PALAPA";

  lugar: string;

  horario:
    | "OCHO_UNA"
    | "NUEVE_DOS"
    | "CUATRO_NUEVE"
    | "CINCO_DIEZ";

  fecha: string;

  userId: string;
};

type User = {
  id: string;
  name: string;
  accionNumber: string;
};

type ReservaEdit = {
  id: string;

  userId: string;

  tipo: "SALON" | "PALAPA";

  lugar: string;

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

type Disponibilidad = {
  disponible: boolean;

  bloqueado: boolean;

  reservas: ReservaDia[];

  ocupados: number;

  restantes: number;

  limite: number;

  motivo?: string;
};

type Props = {
  isOpen: boolean;

  onClose: () => void;

  onSuccess: () => void;

  defaultDate?: string;

  reserva?: ReservaEdit | null;
};

type FormState = {
  userId: string;

  tipo: "SALON" | "PALAPA";

  lugar: string;

  horario:
    | "OCHO_UNA"
    | "NUEVE_DOS"
    | "CUATRO_NUEVE"
    | "CINCO_DIEZ"
    | "";

  fecha: string;
};

const EMPTY_FORM: FormState = {
  userId: "",

  tipo: "SALON",

  lugar: "",

  horario: "",

  fecha: "",
};

export default function ReservaModal({
  isOpen,
  onClose,
  onSuccess,
  defaultDate,
  reserva,
}: Props) {
  const [loading, setLoading] = useState(false);

  const [reservasDia, setReservasDia] = useState<
    ReservaDia[]
  >([]);

  const [users, setUsers] = useState<User[]>([]);

  const [form, setForm] =
    useState<FormState>(EMPTY_FORM);

  const [disponibilidad, setDisponibilidad] =
    useState<Disponibilidad | null>(null);

  /*
   * IDs de socios que tienen una reserva
   * activa (hoy o futura).
   */
  const [sociosConReserva, setSociosConReserva] =
    useState<string[]>([]);

  /*
   * Texto escrito en el buscador.
   */
  const [busquedaSocio, setBusquedaSocio] =
    useState("");

  /*
   * Controla si mostramos los resultados.
   */
  const [
    mostrarResultadosSocio,
    setMostrarResultadosSocio,
  ] = useState(false);

  const isEditing = !!reserva;

  /* -----------------------------------
     ETIQUETAS HORARIOS
  ----------------------------------- */

  const horarioLabels: Record<string, string> = {
    OCHO_UNA: "8 PM - 1 AM",

    NUEVE_DOS: "9 PM - 2 AM",

    CUATRO_NUEVE: "4 PM - 9 PM",

    CINCO_DIEZ: "5 PM - 10 PM",
  };

  /* -----------------------------------
     MÍNIMO MAÑANA
  ----------------------------------- */

  const manana = new Date();

  manana.setHours(0, 0, 0, 0);

  manana.setDate(manana.getDate() + 1);

  const minDate = `${manana.getFullYear()}-${String(
    manana.getMonth() + 1,
  ).padStart(2, "0")}-${String(
    manana.getDate(),
  ).padStart(2, "0")}`;

  /* -----------------------------------
     CONVERTIR FECHA A YYYY-MM-DD
  ----------------------------------- */

  const formatDateForInput = (
    fecha: Date | string,
  ) => {
    const date =
      fecha instanceof Date
        ? fecha
        : new Date(fecha);

    if (isNaN(date.getTime())) {
      return "";
    }

    return `${date.getFullYear()}-${String(
      date.getMonth() + 1,
    ).padStart(2, "0")}-${String(
      date.getDate(),
    ).padStart(2, "0")}`;
  };

  /* -----------------------------------
     CARGAR DISPONIBILIDAD
  ----------------------------------- */

  const loadDisponibilidad = async (
    fecha: string,
    tipo?: string,
  ) => {
    if (!fecha) {
      setDisponibilidad(null);

      setReservasDia([]);

      return;
    }

    try {
      const res = await fetch(
        "/api/reservas/disponibilidad",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            fecha,

            ...(tipo
              ? {
                  tipo,
                }
              : {}),
          }),
        },
      );

      const data = await res.json();

      if (!res.ok) {
        setDisponibilidad(null);

        setReservasDia([]);

        return;
      }

      setDisponibilidad(data);

      setReservasDia(
        Array.isArray(data.reservas)
          ? data.reservas
          : [],
      );
    } catch (error) {
      console.error(
        "Error cargando disponibilidad:",
        error,
      );

      setDisponibilidad(null);

      setReservasDia([]);
    }
  };

  /* -----------------------------------
     CARGAR SOCIOS
  ----------------------------------- */

  useEffect(() => {
    if (!isOpen) return;

    const loadUsers = async () => {
      try {
        const res = await fetch(
          "/api/user",
        );

        if (!res.ok) return;

        const data: User[] =
          await res.json();

        setUsers(
          Array.isArray(data)
            ? data
            : [],
        );
      } catch (error) {
        console.error(
          "Error cargando usuarios:",
          error,
        );
      }
    };

    loadUsers();
  }, [isOpen]);

  /* -----------------------------------
     CARGAR SOCIOS CON RESERVA ACTIVA
  ----------------------------------- */

  useEffect(() => {
    if (!isOpen) return;

    const loadSociosConReserva =
      async () => {
        try {
          const res = await fetch(
            "/api/reservas/activas",
          );

          if (!res.ok) {
            console.error(
              "No se pudieron cargar las reservas activas.",
            );

            setSociosConReserva([]);

            return;
          }

          const data =
            await res.json();

          setSociosConReserva(
            Array.isArray(
              data.userIds,
            )
              ? data.userIds
              : [],
          );
        } catch (error) {
          console.error(
            "Error cargando socios con reserva activa:",
            error,
          );

          setSociosConReserva([]);
        }
      };

    loadSociosConReserva();
  }, [isOpen]);

  /* -----------------------------------
     CARGAR RESERVA / NUEVA RESERVA
  ----------------------------------- */

  useEffect(() => {
    if (!isOpen) return;

    const loadData = async () => {
      /* ===============================
         EDICIÓN
      =============================== */

      if (reserva) {
        const fechaFormateada =
          formatDateForInput(
            reserva.fecha,
          );

        if (!fechaFormateada) {
          console.error(
            "Fecha inválida en reserva:",
            reserva.fecha,
          );

          return;
        }

        const nextForm: FormState = {
          userId:
            reserva.userId,

          tipo:
            reserva.tipo,

          lugar:
            reserva.lugar,

          horario:
            reserva.horario,

          fecha:
            fechaFormateada,
        };

        setForm(nextForm);

        /*
         * Mostramos el socio actual.
         */
        if (reserva.user) {
          setBusquedaSocio(
            reserva.user.accionNumber
              ? `${reserva.user.name} — Acción #${reserva.user.accionNumber}`
              : reserva.user.name,
          );
        } else {
          setBusquedaSocio("");
        }

        setMostrarResultadosSocio(
          false,
        );

        await loadDisponibilidad(
          fechaFormateada,
          reserva.tipo,
        );

        return;
      }

      /* ===============================
         NUEVA RESERVA CON FECHA
      =============================== */

      if (defaultDate) {
        const nextForm: FormState = {
          ...EMPTY_FORM,

          fecha:
            defaultDate,
        };

        setForm(nextForm);

        setBusquedaSocio("");

        setMostrarResultadosSocio(
          false,
        );

        await loadDisponibilidad(
          defaultDate,
        );

        return;
      }

      /* ===============================
         NUEVA RESERVA VACÍA
      =============================== */

      setForm(
        EMPTY_FORM,
      );

      setBusquedaSocio("");

      setMostrarResultadosSocio(
        false,
      );

      setDisponibilidad(
        null,
      );

      setReservasDia([]);
    };

    loadData();
  }, [
    reserva,
    isOpen,
    defaultDate,
  ]);

  /* -----------------------------------
     SOCIO ACTUAL
  ----------------------------------- */

  const socioActual =
    isEditing
      ? reserva?.user ||
        users.find(
          (user) =>
            user.id ===
            reserva?.userId,
        )
      : null;

  /* -----------------------------------
     BUSCAR SOCIOS
  ----------------------------------- */

  const sociosFiltrados =
    useMemo(() => {
      const texto =
        busquedaSocio
          .trim()
          .toLowerCase();

      /*
       * Sin texto mostramos únicamente
       * los primeros 10 socios.
       */
      if (!texto) {
        return users.slice(0, 10);
      }

      /*
       * Buscamos por:
       * - nombre
       * - número de acción
       */
      return users
        .filter((user) => {
          const nombre =
            user.name
              ?.toLowerCase() ||
            "";

          const accion =
            user.accionNumber
              ?.toLowerCase() ||
            "";

          return (
            nombre.includes(
              texto,
            ) ||
            accion.includes(
              texto,
            )
          );
        })
        .slice(0, 10);
    }, [
      users,
      busquedaSocio,
    ]);

  /* -----------------------------------
     SELECCIONAR SOCIO
  ----------------------------------- */

  const handleSeleccionarSocio = (
    user: User,
  ) => {
    /*
     * Si el socio ya tiene una reserva
     * activa, no permitimos seleccionarlo.
     */
    if (
      sociosConReserva.includes(
        user.id,
      )
    ) {
      return;
    }

    setForm((prev) => ({
      ...prev,

      userId:
        user.id,
    }));

    setBusquedaSocio(
      `${user.name} — Acción #${user.accionNumber}`,
    );

    setMostrarResultadosSocio(
      false,
    );
  };

  /* -----------------------------------
     LIMPIAR SOCIO
  ----------------------------------- */

  const handleLimpiarSocio = () => {
    if (isEditing) return;

    setForm((prev) => ({
      ...prev,

      userId: "",
    }));

    setBusquedaSocio("");

    setMostrarResultadosSocio(
      true,
    );
  };

  /* -----------------------------------
     CAMBIOS DEL FORMULARIO
  ----------------------------------- */

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement
    >,
  ) => {
    const {
      name,
      value,
    } = e.target;

    /* -----------------------------
       SOCIO
    ----------------------------- */

    if (
      name === "userId" &&
      isEditing
    ) {
      return;
    }

    /* -----------------------------
       CAMBIO DE LUGAR
    ----------------------------- */

    if (
      name === "lugar"
    ) {
      if (!value) {
        setForm((prev) => ({
          ...prev,

          lugar: "",

          tipo: "SALON",

          horario: "",
        }));

        setDisponibilidad(
          null,
        );

        setReservasDia([]);

        return;
      }

      const config =
        RULES[
          value as keyof typeof RULES
        ];

      if (!config) return;

      setForm((prev) => ({
        ...prev,

        lugar:
          value,

        tipo:
          config.tipo,

        horario:
          "",
      }));

      setDisponibilidad(
        null,
      );

      if (form.fecha) {
        loadDisponibilidad(
          form.fecha,
          config.tipo,
        );
      }

      return;
    }

    /* -----------------------------
       CAMBIO DE HORARIO
    ----------------------------- */

    if (
      name === "horario"
    ) {
      setForm((prev) => ({
        ...prev,

        horario:
          value as FormState["horario"],
      }));

      return;
    }

    /* -----------------------------
       CAMBIO DE FECHA
    ----------------------------- */

    if (
      name === "fecha"
    ) {
      setForm((prev) => ({
        ...prev,

        fecha:
          value,
      }));

      setDisponibilidad(
        null,
      );

      setReservasDia([]);

      loadDisponibilidad(
        value,
        form.tipo,
      );

      return;
    }

    /* -----------------------------
       RESTO
    ----------------------------- */

    setForm((prev) => ({
      ...prev,

      [name]: value,
    }));
  };

  /* -----------------------------------
     CONFIGURACIÓN DEL LUGAR
  ----------------------------------- */

  const config =
    RULES[
      form.lugar as keyof typeof RULES
    ];

  const horariosDisponibles =
    config?.horarios || [];

  /* -----------------------------------
     DÍA DE SEMANA
  ----------------------------------- */

  let diaSemana:
    | number
    | null = null;

  if (form.fecha) {
    const [
      year,
      month,
      day,
    ] =
      form.fecha
        .split("-")
        .map(Number);

    diaSemana =
      new Date(
        year,
        month - 1,
        day,
      ).getDay();
  }

  /* -----------------------------------
     LUGARES PERMITIDOS
  ----------------------------------- */

  const lugaresDisponibles =
    Object.entries(
      RULES,
    ).filter(
      ([, value]) => {
        if (
          diaSemana ===
          null
        ) {
          return true;
        }

        return value.diasPermitidos.includes(
          diaSemana,
        );
      },
    );

  /* -----------------------------------
     RESERVAS VÁLIDAS
  ----------------------------------- */

  const reservasValidas =
    reservasDia.filter(
      (r) =>
        r.id !==
        reserva?.id,
    );

  /* -----------------------------------
     PALAPAS
  ----------------------------------- */

  const palapasOcupadas =
    reservasValidas.filter(
      (r) =>
        r.tipo ===
        "PALAPA",
    ).length;

  const PALAPAS_TOTAL = 5;

  const palapasRestantes =
    Math.max(
      0,
      PALAPAS_TOTAL -
        palapasOcupadas,
    );

  const palapasAgotadas =
    palapasOcupadas >=
    PALAPAS_TOTAL;

  /* -----------------------------------
     SALÓN OCUPADO
  ----------------------------------- */

  const salonOcupado =
    form.tipo ===
      "SALON" &&
    !!form.lugar &&
    reservasValidas.some(
      (r) =>
        r.tipo ===
          "SALON" &&
        r.lugar ===
          form.lugar,
    );

  /* -----------------------------------
     REGLAS DEL LUGAR
  ----------------------------------- */

  const reglasLugar =
    form.lugar
      ? RULES[
          form.lugar as keyof typeof RULES
        ]
      : null;

  /* -----------------------------------
     DÍA PERMITIDO
  ----------------------------------- */

  const diaPermitido =
    reglasLugar &&
    diaSemana !== null
      ? reglasLugar.diasPermitidos.includes(
          diaSemana,
        )
      : true;

  /* -----------------------------------
     FECHA BLOQUEADA
  ----------------------------------- */

  const fechaBloqueada =
    !!disponibilidad?.bloqueado;

  /* -----------------------------------
     DISPONIBILIDAD REAL
  ----------------------------------- */

  let disponibleActual =
    false;

  if (
    form.lugar &&
    form.horario &&
    diaPermitido &&
    !fechaBloqueada
  ) {
    if (
      form.tipo ===
      "PALAPA"
    ) {
      disponibleActual =
        !palapasAgotadas;
    } else {
      disponibleActual =
        !salonOcupado;
    }
  }

  /* -----------------------------------
     BLOQUEO ACTUAL
  ----------------------------------- */

  const bloqueado =
    !diaPermitido ||
    fechaBloqueada ||
    !disponibleActual;

  /* -----------------------------------
     VALIDACIÓN
  ----------------------------------- */

  const isValid =
    !!form.userId &&
    !!form.lugar &&
    !!form.fecha &&
    !!form.horario;

  /* -----------------------------------
     GUARDAR
  ----------------------------------- */

  const handleSubmit = async () => {
    if (!isValid) {
      alert(
        "Completa todos los campos",
      );

      return;
    }

    if (bloqueado) {
      alert(
        "Horario no disponible",
      );

      return;
    }

    /*
     * Seguridad adicional del frontend.
     */
    if (
      !isEditing &&
      sociosConReserva.includes(
        form.userId,
      )
    ) {
      alert(
        "Este socio ya tiene una reserva activa.",
      );

      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        "/api/reservas",
        {
          method:
            isEditing
              ? "PUT"
              : "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body:
            JSON.stringify(
              isEditing
                ? {
                    id:
                      reserva!.id,

                    ...form,
                  }
                : form,
            ),
        },
      );

      const data =
        await res.json();

      if (!res.ok) {
        alert(
          data.error ||
            "Error",
        );

        return;
      }

      onSuccess();

      onClose();

      setForm(
        EMPTY_FORM,
      );

      setBusquedaSocio("");

      setMostrarResultadosSocio(
        false,
      );

      setDisponibilidad(
        null,
      );

      setReservasDia([]);
    } catch (error) {
      console.error(
        "Error guardando reserva:",
        error,
      );

      alert(
        "Error de conexión",
      );
    } finally {
      setLoading(false);
    }
  };

  /* -----------------------------------
     NOMBRE DEL LUGAR
  ----------------------------------- */

  const nombreLugar = (
    key: string,
  ) => {
    if (
      key ===
      "SALON_PRESIDENTE"
    ) {
      return "Salón Presidente";
    }

    if (
      key ===
      "SALON_PIÑATA"
    ) {
      return "Salón Piñata";
    }

    return "Palapa";
  };

  /* -----------------------------------
     RENDER
  ----------------------------------- */

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
      <div className="bg-white w-full max-w-xl rounded-3xl p-6 max-h-[90vh] overflow-y-auto">

        <h2 className="text-2xl font-bold mb-5">
          {isEditing
            ? "Editar Reserva"
            : "Nueva Reserva"}
        </h2>

        <div className="space-y-4">

          {/* =========================
              SOCIO
          ========================= */}

          <div>
            <label className="block text-sm font-medium mb-1">
              Socio
            </label>

            {isEditing ? (
              <div className="w-full border p-3 rounded-xl bg-gray-100 text-gray-700">
                {socioActual ? (
                  <>
                    <div className="font-semibold">
                      {
                        socioActual.name
                      }
                    </div>

                    {socioActual.accionNumber && (
                      <div className="text-sm text-gray-500">
                        Acción #
                        {
                          socioActual.accionNumber
                        }
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-gray-500">
                    Cargando socio...
                  </div>
                )}
              </div>
            ) : (
              <div className="relative">

                {/* BUSCADOR */}

                <div className="relative">
                  <input
                    type="text"
                    value={
                      busquedaSocio
                    }
                    onChange={(e) => {
                      const value =
                        e.target
                          .value;

                      setBusquedaSocio(
                        value,
                      );

                      setMostrarResultadosSocio(
                        true,
                      );

                      /*
                       * Si cambia el texto,
                       * quitamos la selección
                       * anterior.
                       */
                      if (
                        form.userId
                      ) {
                        setForm(
                          (prev) => ({
                            ...prev,

                            userId:
                              "",
                          }),
                        );
                      }
                    }}
                    onFocus={() =>
                      setMostrarResultadosSocio(
                        true,
                      )
                    }
                    placeholder="Buscar por nombre o número de acción..."
                    className="w-full border p-3 pr-10 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    autoComplete="off"
                  />

                  {busquedaSocio && (
                    <button
                      type="button"
                      onClick={
                        handleLimpiarSocio
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 text-lg"
                      aria-label="Limpiar socio"
                    >
                      ×
                    </button>
                  )}
                </div>

                {/* RESULTADOS */}

                {mostrarResultadosSocio &&
                  busquedaSocio.trim() !==
                    "" && (
                    <div className="absolute z-30 w-full mt-2 bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden">

                      {sociosFiltrados.length ===
                      0 ? (
                        <div className="p-4 text-sm text-gray-500">
                          No se encontraron socios.
                        </div>
                      ) : (
                        <div className="max-h-64 overflow-y-auto">

                          {sociosFiltrados.map(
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
                                    handleSeleccionarSocio(
                                      user,
                                    )
                                  }
                                  className={`w-full text-left p-4 border-b last:border-b-0 transition ${
                                    tieneReserva
                                      ? "bg-gray-50 text-gray-400 cursor-not-allowed"
                                      : "hover:bg-emerald-50"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-3">

                                    <div className="min-w-0">
                                      <div
                                        className={`font-semibold truncate ${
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
                                          user.accionNumber
                                        }
                                      </div>
                                    </div>

                                    {tieneReserva ? (
                                      <span className="text-xs font-semibold text-red-500 whitespace-nowrap">
                                        🔴 Ya tiene reserva
                                      </span>
                                    ) : (
                                      <span className="text-xs font-semibold text-emerald-600 whitespace-nowrap">
                                        🟢 Disponible
                                      </span>
                                    )}

                                  </div>
                                </button>
                              );
                            },
                          )}

                        </div>
                      )}

                    </div>
                  )}

                {/* SOCIO SELECCIONADO */}

                {form.userId &&
                  !mostrarResultadosSocio && (
                    <div className="mt-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3">

                      {users.find(
                        (user) =>
                          user.id ===
                          form.userId,
                      ) && (
                        <div className="flex items-center justify-between gap-3">

                          <div>
                            <div className="font-semibold text-emerald-800">
                              {
                                users.find(
                                  (user) =>
                                    user.id ===
                                    form.userId,
                                )!.name
                              }
                            </div>

                            <div className="text-sm text-emerald-700">
                              Acción #
                              {
                                users.find(
                                  (user) =>
                                    user.id ===
                                    form.userId,
                                )!.accionNumber
                              }
                            </div>
                          </div>

                          <span className="text-emerald-600 font-bold">
                            ✓
                          </span>

                        </div>
                      )}

                    </div>
                  )}

                <p className="text-xs text-gray-500 mt-1">
                  Busca por nombre o número de acción.
                </p>

              </div>
            )}
          </div>

          {/* =========================
              FECHA
          ========================= */}

          <div>
            <label className="block text-sm font-medium mb-1">
              Fecha
            </label>

            <input
              type="date"
              name="fecha"
              value={
                form.fecha
              }
              min={minDate}
              onChange={
                handleChange
              }
              className="w-full border p-3 rounded-xl"
            />
          </div>

          {/* =========================
              LUGAR
          ========================= */}

          <div>
            <label className="block text-sm font-medium mb-1">
              Lugar
            </label>

            <select
              name="lugar"
              value={
                form.lugar
              }
              onChange={
                handleChange
              }
              className="w-full border p-3 rounded-xl bg-white"
              disabled={
                !form.fecha
              }
            >
              <option value="">
                {!form.fecha
                  ? "Primero selecciona una fecha"
                  : "Seleccionar lugar"}
              </option>

              {lugaresDisponibles.map(
                ([key]) => (
                  <option
                    key={key}
                    value={key}
                  >
                    {nombreLugar(
                      key,
                    )}
                  </option>
                ),
              )}
            </select>
          </div>

          {/* =========================
              HORARIO
          ========================= */}

          <div>
            <label className="block text-sm font-medium mb-1">
              Horario
            </label>

            <select
              name="horario"
              value={
                form.horario
              }
              onChange={
                handleChange
              }
              className="w-full border p-3 rounded-xl bg-white"
              disabled={
                !form.lugar
              }
            >
              <option value="">
                {!form.lugar
                  ? "Primero selecciona un lugar"
                  : "Seleccionar horario"}
              </option>

              {horariosDisponibles.map(
                (h) => {
                  const estaAgotado =
                    form.tipo ===
                      "PALAPA" &&
                    palapasAgotadas;

                  const salonNoDisponible =
                    form.tipo ===
                      "SALON" &&
                    salonOcupado;

                  const deshabilitado =
                    estaAgotado ||
                    salonNoDisponible;

                  return (
                    <option
                      key={h}
                      value={h}
                      disabled={
                        deshabilitado
                      }
                    >
                      {
                        horarioLabels[
                          h
                        ]
                      }

                      {estaAgotado
                        ? " — AGOTADO"
                        : salonNoDisponible
                          ? " — OCUPADO"
                          : ""}
                    </option>
                  );
                },
              )}
            </select>
          </div>

          {/* =========================
              ESTADO
          ========================= */}

          <div className="rounded-2xl border p-4">

            {!form.fecha ? (
              <p className="text-sm text-gray-500">
                Selecciona una fecha para consultar la disponibilidad.
              </p>
            ) : !form.lugar ? (
              <p className="text-sm text-gray-500">
                Selecciona un lugar.
              </p>
            ) : !form.horario ? (
              <p className="text-sm text-gray-500">
                Selecciona un horario.
              </p>
            ) : !diaPermitido ? (
              <div className="space-y-2">
                <div className="text-red-600 font-semibold text-lg">
                  🔴 Día no permitido
                </div>

                <p className="text-sm text-gray-600">
                  Ese lugar no puede reservarse ese día.
                </p>
              </div>
            ) : fechaBloqueada ? (
              <div className="space-y-2">
                <div className="text-red-600 font-semibold text-lg">
                  🔴 Fecha bloqueada
                </div>

                <p className="text-sm text-gray-600">
                  {disponibilidad?.motivo ||
                    "La fecha está bloqueada."}
                </p>
              </div>
            ) : form.tipo ===
                "PALAPA" &&
              palapasAgotadas ? (
              <div className="space-y-2">
                <div className="text-red-600 font-semibold text-lg">
                  🔴 No hay palapas disponibles
                </div>

                <p className="text-sm text-gray-600">
                  Las 5 palapas están ocupadas ese día.
                </p>

                <p className="text-sm text-gray-600">
                  Ocupación:{" "}
                  {
                    palapasOcupadas
                  }
                  /5
                </p>
              </div>
            ) : form.tipo ===
                "SALON" &&
              salonOcupado ? (
              <div className="space-y-2">
                <div className="text-red-600 font-semibold text-lg">
                  🔴 Salón ocupado
                </div>

                <p className="text-sm text-gray-600">
                  Ese salón ya tiene una reserva para ese día.
                </p>
              </div>
            ) : form.tipo ===
                "PALAPA" ? (
              <div className="space-y-3">

                <div>
                  {palapasRestantes ===
                  1 ? (
                    <span className="text-yellow-600 font-semibold text-lg">
                      🟡 Última palapa disponible
                    </span>
                  ) : (
                    <span className="text-green-600 font-semibold text-lg">
                      🟢 Disponible
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>
                      Ocupación
                    </span>

                    <span>
                      {
                        palapasOcupadas
                      }
                      /5
                    </span>
                  </div>

                  <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{
                        width: `${
                          (palapasOcupadas /
                            5) *
                          100
                        }%`,
                      }}
                    />
                  </div>

                  <p className="text-sm text-gray-600 mt-2">
                    {
                      palapasRestantes
                    }{" "}
                    {palapasRestantes ===
                    1
                      ? "lugar disponible"
                      : "lugares disponibles"}
                  </p>

                  <p className="text-xs text-gray-500 mt-1">
                    Las 5 palapas se comparten entre ambos horarios.
                  </p>
                </div>

              </div>
            ) : (
              <div className="space-y-2">

                <div className="text-green-600 font-semibold text-lg">
                  🟢 Disponible
                </div>

                <p className="text-sm text-gray-600">
                  El lugar está disponible para ese día.
                </p>

              </div>
            )}

          </div>

          {/* =========================
              BOTONES
          ========================= */}

          <div className="flex justify-end gap-3 pt-4">

            <button
              onClick={
                onClose
              }
              disabled={
                loading
              }
              className="px-4 py-2 bg-gray-200 rounded-xl"
            >
              Cancelar
            </button>

            <button
              onClick={
                handleSubmit
              }
              disabled={
                loading ||
                !isValid ||
                bloqueado
              }
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl disabled:opacity-50"
            >
              {loading
                ? isEditing
                  ? "Actualizando..."
                  : "Guardando..."
                : isEditing
                  ? "Actualizar"
                  : "Guardar"}
            </button>

          </div>

        </div>
      </div>
    </div>
  );
}