import { prisma } from "@/lib/prisma";

import { NextResponse } from "next/server";

import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";

/* -----------------------------------
   validar admin
----------------------------------- */

const isAdmin = (role?: string) => {
  return (
    role === "ADMIN" ||
    role === "SUPERADMIN"
  );
};

/* -----------------------------------
   CREAR BLOQUEO
----------------------------------- */

export async function POST(req: Request) {
  try {
    const session =
      await getServerSession(authOptions);

    if (
      !session ||
      !isAdmin(session.user.role)
    ) {
      return NextResponse.json(
        {
          error: "No autorizado",
        },
        {
          status: 403,
        }
      );
    }

    const body = await req.json();

    const {
      fecha,
      area,
      motivo,
    } = body;

    if (!fecha || !area) {
      return NextResponse.json(
        {
          error: "Faltan datos",
        },
        {
          status: 400,
        }
      );
    }

    const bloqueo =
      await prisma.bloqueoFecha.create({
        data: {
          fecha: new Date(fecha),
          area,
          motivo,
        },
      });

    return NextResponse.json(
      bloqueo
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error:
          "Error al crear bloqueo",
      },
      {
        status: 500,
      }
    );
  }
}

/* -----------------------------------
   OBTENER BLOQUEOS
----------------------------------- */

export async function GET() {
  try {
    const bloqueos =
      await prisma.bloqueoFecha.findMany({
        orderBy: {
          fecha: "asc",
        },
      });

    return NextResponse.json(
      bloqueos
    );
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error:
          "Error al obtener bloqueos",
      },
      {
        status: 500,
      }
    );
  }
}

/* -----------------------------------
   ELIMINAR BLOQUEO
----------------------------------- */

export async function DELETE(
  req: Request
) {
  try {
    const session =
      await getServerSession(authOptions);

    if (
      !session ||
      !isAdmin(session.user.role)
    ) {
      return NextResponse.json(
        {
          error: "No autorizado",
        },
        {
          status: 403,
        }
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
            "Falta ID del bloqueo",
        },
        {
          status: 400,
        }
      );
    }

    await prisma.bloqueoFecha.delete({
      where: {
        id,
      },
    });

    return NextResponse.json({
      ok: true,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error:
          "Error al eliminar bloqueo",
      },
      {
        status: 500,
      }
    );
  }
}