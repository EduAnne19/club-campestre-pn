import { prisma } from "@/lib/prisma";

import { NextResponse } from "next/server";

export async function GET() {
  try {

    const users =
      await prisma.user.findMany({
        where: {
          role: "SOCIO",
        },

        orderBy: {
          name: "asc",
        },

        select: {
          id: true,
          name: true,
          accionNumber: true,
        },
      });

    return NextResponse.json(
      users
    );

  } catch (error) {

    console.error(error);

    return NextResponse.json(
      {
        error:
          "Error al obtener socios",
      },
      { status: 500 }
    );
  }
}