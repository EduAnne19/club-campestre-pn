import { prisma } from "@/lib/prisma";

import { NextResponse } from "next/server";

import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";

async function obtenerAdmin() {
  const session =
    await getServerSession(authOptions);

  const email =
    session?.user?.email;

  if (!email) {
    return null;
  }

  const user =
    await prisma.user.findUnique({
      where: {
        email,
      },
      select: {
        id: true,
        role: true,
      },
    });

  if (!user || user.role !== "ADMIN") {
    return null;
  }

  return user;
}

/* -----------------------------------
   CREAR BLOQUEO
----------------------------------- */

export async function POST(req: Request) {
  try {
    const admin =
      await obtenerAdmin();

    if (!admin) {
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

    if (
      area !== "SALON" &&
      area !== "PALAPA"
    ) {
      return NextResponse.json(
        {
          error:
            "El área seleccionada no es válida.",
        },
        {
          status: 400,
        }
      );
    }

    const fechaBloqueo =
      new Date(`${fecha}T00:00:00`);

    if (
      Number.isNaN(
        fechaBloqueo.getTime()
      )
    ) {
      return NextResponse.json(
        {
          error:
            "La fecha seleccionada no es válida.",
        },
        {
          status: 400,
        }
      );
    }

    const bloqueoExistente =
      await prisma.bloqueoFecha.findFirst({
        where: {
          fecha: fechaBloqueo,
          area,
        },
      });

    if (bloqueoExistente) {
      return NextResponse.json(
        {
          error:
            "Esta área ya está bloqueada para esa fecha.",
        },
        {
          status: 409,
        }
      );
    }

    const bloqueo =
      await prisma.bloqueoFecha.create({
        data: {
          fecha: fechaBloqueo,
          area,
          motivo:
            motivo ??
            "Bloqueado por administración",
        },
      });

    return NextResponse.json(
      bloqueo
    );
  } catch (error) {
    console.error(
      "Error al crear bloqueo:",
      error
    );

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
    console.error(
      "Error al obtener bloqueos:",
      error
    );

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
    const admin =
      await obtenerAdmin();

    if (!admin) {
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

    const bloqueo =
      await prisma.bloqueoFecha.findUnique({
        where: {
          id,
        },
      });

    if (!bloqueo) {
      return NextResponse.json(
        {
          error:
            "El bloqueo no existe.",
        },
        {
          status: 404,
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
    console.error(
      "Error al eliminar bloqueo:",
      error
    );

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