import { prisma } from "@/lib/prisma";

import { NextResponse } from "next/server";

import { getServerSession } from "next-auth";

import { Session } from "next-auth";

import { authOptions } from "@/lib/auth";

import { RULES } from "@/lib/reservas/rules";

import {
  startOfDay,
  endOfDay,
} from "date-fns";

/* --------------------------------------------------
   validar ADMIN
-------------------------------------------------- */

const requireAdmin = (session: Session) => {
  const role = session?.user?.role;

  return (
    role === "ADMIN" ||
    role === "SUPERADMIN"
  );
};

/* --------------------------------------------------
   POST
   crear reserva
-------------------------------------------------- */

export async function POST(req: Request) {
  try {
    const session =
      await getServerSession(authOptions);

    /* -----------------------------
       validar login
    ----------------------------- */

    if (!session) {
      return NextResponse.json(
        { error: "No autenticado" },
        { status: 401 }
      );
    }

    /* -----------------------------
       validar permisos
    ----------------------------- */

    if (!requireAdmin(session)) {
      return NextResponse.json(
        {
          error:
            "No tienes permisos para crear reservas",
        },
        { status: 403 }
      );
    }

    const body =
      await req.json();

    const {
      userId,
      fecha,
      tipo,
      lugar,
      horario,
    } = body;

    /* -----------------------------
       validar campos
    ----------------------------- */

    if (
      !userId ||
      !fecha ||
      !tipo ||
      !lugar ||
      !horario
    ) {
      return NextResponse.json(
        { error: "Faltan datos" },
        { status: 400 }
      );
    }

    const [year, month, day] =
      fecha.split("-").map(Number);

    const fechaReserva =
      new Date(
        year,
        month - 1,
        day
      );

    /* -----------------------------
       validar mínimo mañana
    ----------------------------- */

    const hoy =
      new Date();

    hoy.setHours(
      0,
      0,
      0,
      0
    );

    const manana =
      new Date(hoy);

    manana.setDate(
      manana.getDate() + 1
    );

    fechaReserva.setHours(
      0,
      0,
      0,
      0
    );

    if (
      fechaReserva < manana
    ) {
      return NextResponse.json(
        {
          error:
            "Las reservas deben hacerse mínimo con 1 día de anticipación",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       validar reglas del lugar
    ----------------------------- */

    const config =
      RULES[
        lugar as keyof typeof RULES
      ];

    if (!config) {
      return NextResponse.json(
        {
          error:
            "Lugar inválido",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       validar tipo correcto
    ----------------------------- */

    if (config.tipo !== tipo) {
      return NextResponse.json(
        {
          error:
            "El tipo no coincide con el lugar",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       validar horario permitido
    ----------------------------- */

    if (
      !config.horarios.includes(
        horario
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Horario no permitido para ese lugar",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       validar día permitido
    ----------------------------- */

    const diaSemana =
      fechaReserva.getDay();

    if (
      !config.diasPermitidos.includes(
        diaSemana
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Ese día no está permitido para ese lugar",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       validar bloqueo global
    ----------------------------- */

    const bloqueo =
      await prisma.bloqueoFecha.findFirst({
        where: {
          fecha: {
            gte:
              startOfDay(
                fechaReserva
              ),

            lte:
              endOfDay(
                fechaReserva
              ),
          },

          area: tipo,

          activo: true,
        },
      });

    if (bloqueo) {
      return NextResponse.json(
        {
          error:
            bloqueo.motivo ||
            "Ese día está bloqueado",
        },
        { status: 400 }
      );
    }

    /* ------------------------------------------------
       REGLA:
       UN SOCIO SOLO PUEDE TENER
       UNA RESERVA ACTIVA
       
       IMPORTANTE:
       Solo consideramos reservas
       de hoy en adelante.

       Las reservas históricas NO
       bloquean al socio.
    ------------------------------------------------ */

    const reservaActiva =
      await prisma.reserva.findFirst({
        where: {
          userId,

          fecha: {
            gte: startOfDay(
              new Date()
            ),
          },
        },
        orderBy: {
          fecha: "asc",
        },
      });

    if (reservaActiva) {
      return NextResponse.json(
        {
          error:
            "El socio ya tiene una reserva activa",
        },
        { status: 400 }
      );
    }

    /* ------------------------------------------------
       SALONES
    ------------------------------------------------ */

    if (tipo === "SALON") {
      const salonReservado =
        await prisma.reserva.findFirst({
          where: {
            fecha: {
              gte:
                startOfDay(
                  fechaReserva
                ),

              lte:
                endOfDay(
                  fechaReserva
                ),
            },

            lugar,
          },
        });

      if (salonReservado) {
        return NextResponse.json(
          {
            error:
              "Ese salón ya está reservado ese día",
          },
          { status: 400 }
        );
      }
    }

    /* ------------------------------------------------
       PALAPAS
       5 EN TOTAL POR DÍA
    ------------------------------------------------ */

    if (tipo === "PALAPA") {
      const totalPalapas =
        await prisma.reserva.count({
          where: {
            fecha: {
              gte:
                startOfDay(
                  fechaReserva
                ),

              lte:
                endOfDay(
                  fechaReserva
                ),
            },

            tipo: "PALAPA",
          },
        });

      if (totalPalapas >= 5) {
        return NextResponse.json(
          {
            error:
              "Ya no hay palapas disponibles para ese día",
          },
          { status: 400 }
        );
      }
    }

    /* -----------------------------
       crear reserva
    ----------------------------- */

    const reserva =
      await prisma.reserva.create({
        data: {
          userId,

          fecha:
            fechaReserva,

          tipo,

          lugar,

          horario,
        },
      });

    return NextResponse.json(
      reserva
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error:
          "Error interno del servidor",
      },
      { status: 500 }
    );
  }
}


/* --------------------------------------------------
   PUT
   editar reserva
-------------------------------------------------- */

export async function PUT(req: Request) {
  try {
    const session =
      await getServerSession(authOptions);

    /* -----------------------------
       validar login
    ----------------------------- */

    if (!session) {
      return NextResponse.json(
        {
          error: "No autenticado",
        },
        { status: 401 }
      );
    }

    /* -----------------------------
       validar permisos
    ----------------------------- */

    if (!requireAdmin(session)) {
      return NextResponse.json(
        {
          error:
            "No tienes permisos para editar reservas",
        },
        { status: 403 }
      );
    }

    /* -----------------------------
       recibir datos
    ----------------------------- */

    const body =
      await req.json();

    const {
      id,
      userId,
      fecha,
      tipo,
      lugar,
      horario,
    } = body;

    /* -----------------------------
       validar campos
    ----------------------------- */

    if (
      !id ||
      !userId ||
      !fecha ||
      !tipo ||
      !lugar ||
      !horario
    ) {
      return NextResponse.json(
        {
          error: "Faltan datos",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       buscar reserva actual
    ----------------------------- */

    const reservaActual =
      await prisma.reserva.findUnique({
        where: {
          id,
        },
      });

    if (!reservaActual) {
      return NextResponse.json(
        {
          error:
            "La reserva no existe",
        },
        { status: 404 }
      );
    }

    /* ------------------------------------------------
       PROTEGER SOCIO

       El socio NO puede cambiarse.

       Aunque alguien intente mandar otro
       userId manualmente desde el navegador,
       será rechazado.
    ------------------------------------------------ */

    if (
      userId !==
      reservaActual.userId
    ) {
      return NextResponse.json(
        {
          error:
            "No se puede cambiar el socio de una reserva existente",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       convertir fecha
    ----------------------------- */

    const [year, month, day] =
      fecha.split("-").map(Number);

    const fechaReserva =
      new Date(
        year,
        month - 1,
        day
      );

    fechaReserva.setHours(
      0,
      0,
      0,
      0
    );

    /* -----------------------------
       validar fecha
    ----------------------------- */

    if (
      isNaN(
        fechaReserva.getTime()
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Fecha inválida",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       validar mínimo mañana
    ----------------------------- */

    const hoy =
      new Date();

    hoy.setHours(
      0,
      0,
      0,
      0
    );

    const manana =
      new Date(hoy);

    manana.setDate(
      manana.getDate() + 1
    );

    if (
      fechaReserva < manana
    ) {
      return NextResponse.json(
        {
          error:
            "Las reservas deben hacerse mínimo con 1 día de anticipación",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       validar reglas del lugar
    ----------------------------- */

    const config =
      RULES[
        lugar as keyof typeof RULES
      ];

    if (!config) {
      return NextResponse.json(
        {
          error:
            "Lugar inválido",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       validar tipo
    ----------------------------- */

    if (
      config.tipo !== tipo
    ) {
      return NextResponse.json(
        {
          error:
            "El tipo no coincide con el lugar",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       validar horario
    ----------------------------- */

    if (
      !config.horarios.includes(
        horario
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Horario no permitido para ese lugar",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       validar día permitido
    ----------------------------- */

    const diaSemana =
      fechaReserva.getDay();

    if (
      !config.diasPermitidos.includes(
        diaSemana
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Ese día no está permitido para ese lugar",
        },
        { status: 400 }
      );
    }

    /* -----------------------------
       validar bloqueo global
    ----------------------------- */

    const bloqueo =
      await prisma.bloqueoFecha.findFirst({
        where: {
          fecha: {
            gte:
              startOfDay(
                fechaReserva
              ),

            lte:
              endOfDay(
                fechaReserva
              ),
          },

          area: tipo,

          activo: true,
        },
      });

    if (bloqueo) {
      return NextResponse.json(
        {
          error:
            bloqueo.motivo ||
            "Ese día está bloqueado",
        },
        { status: 400 }
      );
    }

    /* ------------------------------------------------
       SALONES

       Se excluye la reserva actual.
    ------------------------------------------------ */

    if (
      tipo === "SALON"
    ) {
      const salonReservado =
        await prisma.reserva.findFirst({
          where: {
            id: {
              not: id,
            },

            fecha: {
              gte:
                startOfDay(
                  fechaReserva
                ),

              lte:
                endOfDay(
                  fechaReserva
                ),
            },

            lugar,
          },
        });

      if (salonReservado) {
        return NextResponse.json(
          {
            error:
              "Ese salón ya está reservado ese día",
          },
          { status: 400 }
        );
      }
    }

    /* ------------------------------------------------
       PALAPAS

       Máximo 5 por día.
    ------------------------------------------------ */

    if (
      tipo === "PALAPA"
    ) {
      const totalPalapas =
        await prisma.reserva.count({
          where: {
            id: {
              not: id,
            },

            fecha: {
              gte:
                startOfDay(
                  fechaReserva
                ),

              lte:
                endOfDay(
                  fechaReserva
                ),
            },

            tipo: "PALAPA",
          },
        });

      if (
        totalPalapas >= 5
      ) {
        return NextResponse.json(
          {
            error:
              "Ya no hay palapas disponibles para ese día",
          },
          { status: 400 }
        );
      }
    }

    /* -----------------------------
       actualizar reserva

       IMPORTANTE:
       NO incluimos userId.
       El socio queda intacto.
    ----------------------------- */

    const reservaActualizada =
      await prisma.reserva.update({
        where: {
          id,
        },

        data: {
          fecha:
            fechaReserva,

          tipo,

          lugar,

          horario,
        },

        include: {
          user: true,
        },
      });

    return NextResponse.json(
      reservaActualizada
    );
  } catch (error) {
    console.error(
      "Error actualizando reserva:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Error interno del servidor",
      },
      { status: 500 }
    );
  }
}


/* --------------------------------------------------
   DELETE
   eliminar reserva
-------------------------------------------------- */

export async function DELETE(
  req: Request
) {
  try {
    const session =
      await getServerSession(authOptions);

    if (
      !session ||
      !requireAdmin(session)
    ) {
      return NextResponse.json(
        {
          error:
            "No autorizado",
        },
        { status: 403 }
      );
    }

    const { searchParams } =
      new URL(req.url);

    const id =
      searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          error:
            "Falta ID",
        },
        { status: 400 }
      );
    }

    await prisma.reserva.delete({
      where: {
        id,
      },
    });

    return NextResponse.json({
      message:
        "Reserva eliminada",
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error:
          "Error al eliminar",
      },
      { status: 500 }
    );
  }
}