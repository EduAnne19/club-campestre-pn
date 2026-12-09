
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    const albumes = await prisma.albumGaleria.findMany({
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        createdAt: true,
        _count: {
          select: {
            archivos: true,
          },
        },
      },
    });

    return NextResponse.json(albumes);
  } catch (error) {
    console.error("Error al consultar álbumes:", error);

    return NextResponse.json(
      { error: "No se pudieron consultar los álbumes." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      nombre?: unknown;
      descripcion?: unknown;
    };

    if (
      typeof body.nombre !== "string" ||
      !body.nombre.trim()
    ) {
      return NextResponse.json(
        { error: "El nombre del álbum es obligatorio." },
        { status: 400 }
      );
    }

    const nombre = body.nombre.trim();

    if (nombre.length > 100) {
      return NextResponse.json(
        { error: "El nombre no puede superar los 100 caracteres." },
        { status: 400 }
      );
    }

    if (
      body.descripcion !== undefined &&
      body.descripcion !== null &&
      typeof body.descripcion !== "string"
    ) {
      return NextResponse.json(
        { error: "La descripción no es válida." },
        { status: 400 }
      );
    }

    const descripcion =
      typeof body.descripcion === "string"
        ? body.descripcion.trim() || null
        : null;

    if (descripcion && descripcion.length > 500) {
      return NextResponse.json(
        { error: "La descripción no puede superar los 500 caracteres." },
        { status: 400 }
      );
    }

    const accionNumber = session.user.accionNumber;

    if (!accionNumber) {
      return NextResponse.json(
        { error: "No se pudo identificar al administrador." },
        { status: 401 }
      );
    }

    const administrador = await prisma.user.findUnique({
      where: {
        accionNumber,
      },
      select: {
        id: true,
      },
    });

    if (!administrador) {
      return NextResponse.json(
        { error: "No se encontró al administrador." },
        { status: 401 }
      );
    }

    const album = await prisma.albumGaleria.create({
      data: {
        nombre,
        descripcion,
        creadoPorId: administrador.id,
      },
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        createdAt: true,
        _count: {
          select: {
            archivos: true,
          },
        },
      },
    });

    return NextResponse.json(album, { status: 201 });
  } catch (error) {
    console.error("Error al crear álbum:", error);

    return NextResponse.json(
      { error: "No se pudo crear el álbum." },
      { status: 500 }
    );
  }
}
