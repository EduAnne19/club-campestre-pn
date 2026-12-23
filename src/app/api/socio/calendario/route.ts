
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.accionNumber) {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    if (session.user.role !== "SOCIO") {
      return NextResponse.json(
        { error: "Acceso denegado" },
        { status: 403 }
      );
    }

    const socio = await prisma.user.findUnique({
      where: {
        accionNumber: session.user.accionNumber,
      },
      select: {
        id: true,
      },
    });

    if (!socio) {
      return NextResponse.json(
        { error: "Socio no encontrado" },
        { status: 404 }
      );
    }

    const [reservas, bloqueos] = await Promise.all([
      prisma.reserva.findMany({
        select: {
          id: true,
          fecha: true,
          tipo: true,
          lugar: true,
          horario: true,
          userId: true,
        },
      }),

      prisma.bloqueoFecha.findMany({
        where: {
          activo: true,
        },
        select: {
          id: true,
          fecha: true,
          area: true,
          motivo: true,
          activo: true,
        },
      }),
    ]);

    const reservasSeguras = reservas.map((reserva) => ({
      id: reserva.id,
      fecha: reserva.fecha,
      tipo: reserva.tipo,
      lugar: reserva.lugar,
      horario: reserva.horario,
      esPropia: reserva.userId === socio.id,
    }));

    return NextResponse.json({
      reservas: reservasSeguras,
      bloqueos,
    });
  } catch (error) {
    console.error("Error al obtener calendario del socio:", error);

    return NextResponse.json(
      { error: "Error al obtener calendario" },
      { status: 500 }
    );
  }
}
