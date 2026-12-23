import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const reservas = await prisma.reserva.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            accionNumber: true,
          },
        },
      },
    });

    const bloqueos = await prisma.bloqueoFecha.findMany({
      where: {
        activo: true,
      },
    });

    return NextResponse.json({
      reservas,
      bloqueos,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        error: "Error al obtener calendario",
      },
      { status: 500 }
    );
  }
}