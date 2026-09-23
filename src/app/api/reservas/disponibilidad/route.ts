import { prisma } from "@/lib/prisma";

import { NextResponse } from "next/server";

import {
  startOfDay,
  endOfDay,
} from "date-fns";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const {
      fecha,
      tipo,
      horario,
    } = body;

    /* -----------------------------------
       validar fecha
    ----------------------------------- */

    if (!fecha) {
      return NextResponse.json(
        {
          error: "Faltan datos",
        },
        { status: 400 },
      );
    }

    /* -----------------------------------
       convertir fecha sin problema UTC
    ----------------------------------- */

    const [
      year,
      month,
      day,
    ] = fecha
      .split("-")
      .map(Number);

    const fechaObj =
      new Date(
        year,
        month - 1,
        day,
      );

    /* -----------------------------------
       mínimo mañana
    ----------------------------------- */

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
      fechaObj < manana
    ) {
      return NextResponse.json(
        {
          error:
            "Las reservas deben realizarse mínimo con 1 día de anticipación",
        },
        { status: 400 },
      );
    }

    /* -----------------------------------
       inicio / fin del día
    ----------------------------------- */

    const inicioDia =
      startOfDay(
        fechaObj
      );

    const finDia =
      endOfDay(
        fechaObj
      );

    /* -----------------------------------
       validar bloqueo
    ----------------------------------- */

    const bloqueo =
      tipo
        ? await prisma.bloqueoFecha.findFirst({
            where: {
              fecha: {
                gte: inicioDia,

                lte: finDia,
              },

              area: tipo,

              activo: true,
            },
          })
        : null;

    if (bloqueo) {
      return NextResponse.json({
        disponible: false,

        bloqueado: true,

        motivo:
          bloqueo.motivo ||
          "No disponible",

        reservas: [],

        ocupados: 0,

        restantes: 0,

        limite:
          tipo ===
          "PALAPA"
            ? 5
            : 1,
      });
    }

    /* ==================================================
       PALAPAS
       
       IMPORTANTE:
       
       Las 5 palapas son compartidas.
       
       El máximo es 5 reservas POR DÍA,
       independientemente del horario.
       
       Ejemplo:
       
       3 reservas 4-9
       2 reservas 5-10
       ----------------
       5/5 ocupadas
       
       Ya no se permite una sexta.
    ================================================== */

    if (tipo === "PALAPA") {
      const reservas =
        await prisma.reserva.findMany({
          where: {
            fecha: {
              gte: inicioDia,

              lte: finDia,
            },

            tipo: "PALAPA",
          },

          orderBy: {
            fecha: "asc",
          },
        });

      const ocupados =
        reservas.length;

      const limite = 5;

      const restantes =
        Math.max(
          0,
          limite - ocupados,
        );

      /*
       * Si se está consultando un horario,
       * solamente comprobamos que ese horario
       * sea uno de los horarios válidos.
       *
       * PERO NO filtramos las reservas por horario.
       */

      const disponible =
        restantes > 0;

      return NextResponse.json({
        disponible,

        bloqueado: false,

        reservas,

        ocupados,

        restantes,

        limite,
      });
    }

    /* ==================================================
       SALONES
       
       Para los salones sí nos interesa el lugar
       y el horario solicitado.
       
       Un salón solamente puede tener una reserva
       para ese día.
    ================================================== */

    if (tipo === "SALON") {
      const reservas =
        await prisma.reserva.findMany({
          where: {
            fecha: {
              gte: inicioDia,

              lte: finDia,
            },

            tipo: "SALON",

            ...(horario && {
              horario,
            }),
          },

          orderBy: {
            fecha: "asc",
          },
        });

      const ocupados =
        reservas.length;

      const limite = 1;

      const restantes =
        Math.max(
          0,
          limite - ocupados,
        );

      return NextResponse.json({
        disponible:
          restantes > 0,

        bloqueado: false,

        reservas,

        ocupados,

        restantes,

        limite,
      });
    }

    /* -----------------------------------
       sin tipo
       
       Se utiliza cuando solamente
       queremos consultar la fecha.
    ----------------------------------- */

    const reservas =
      await prisma.reserva.findMany({
        where: {
          fecha: {
            gte: inicioDia,

            lte: finDia,
          },
        },

        orderBy: {
          fecha: "asc",
        },
      });

    return NextResponse.json({
      disponible: true,

      bloqueado: false,

      reservas,

      ocupados:
        reservas.length,

      restantes: 0,

      limite: 0,
    });
  } catch (error) {
    console.error(
      "Error disponibilidad:",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Error al obtener disponibilidad",
      },
      { status: 500 },
    );
  }
}