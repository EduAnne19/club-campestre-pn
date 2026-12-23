
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    const socios = await prisma.user.findMany({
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
        email: true,
        createdAt: true,
        activo: true,
      },
    });

    return NextResponse.json(socios);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Error al obtener socios" },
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

    const body = await request.json();

    const accionNumber =
      typeof body.accionNumber === "string"
        ? body.accionNumber.trim()
        : "";

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    if (!accionNumber || !name || !password) {
      return NextResponse.json(
        { error: "Número de acción, nombre y contraseña son obligatorios" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 8 caracteres" },
        { status: 400 }
      );
    }

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "El correo electrónico no es válido" },
        { status: 400 }
      );
    }

    const socioExistente = await prisma.user.findFirst({
      where: {
        OR: [
          { accionNumber },
          ...(email ? [{ email }] : []),
        ],
      },
      select: {
        accionNumber: true,
        email: true,
      },
    });

    if (socioExistente) {
      if (socioExistente.accionNumber === accionNumber) {
        return NextResponse.json(
          { error: "Este número de acción ya está registrado" },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { error: "Este correo electrónico ya está registrado" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const socio = await prisma.user.create({
      data: {
        name,
        accionNumber,
        email: email || null,
        password: passwordHash,
        role: "SOCIO",
        activo: true,
      },
      select: {
        id: true,
        name: true,
        accionNumber: true,
        email: true,
        createdAt: true,
        activo: true,
      },
    });

    return NextResponse.json(socio, { status: 201 });
  } catch (error) {
    console.error("Error al registrar socio:", error);

    return NextResponse.json(
      { error: "Error al registrar el socio" },
      { status: 500 }
    );
  }
}
