import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";

export async function GET() {
  try {
    const session =
      await getServerSession(
        authOptions,
      );

    if (
      !session?.user ||
      !["ADMIN", "SUPERADMIN"].includes(
        session.user.role,
      )
    ) {
      return NextResponse.json(
        {
          error:
            "No autorizado",
        },
        {
          status: 401,
        },
      );
    }

    const hoy = new Date();

    hoy.setHours(
      0,
      0,
      0,
      0,
    );

    const reservas =
      await prisma.reserva.findMany({
        where: {
          fecha: {
            gte: hoy,
          },
        },
        select: {
          userId: true,
        },
      });

    const userIds = [
      ...new Set(
        reservas.map(
          (reserva) =>
            reserva.userId,
        ),
      ),
    ];

    return NextResponse.json({
      userIds,
    });
  } catch (error) {
    console.error(
      "Error obteniendo reservas activas:",
      error,
    );

    return NextResponse.json(
      {
        error:
          "Error obteniendo reservas activas",
      },
      {
        status: 500,
      },
    );
  }
}