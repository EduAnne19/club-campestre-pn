
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await params;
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

    if (!id || !accionNumber || !name) {
      return NextResponse.json(
        { error: "Número de acción y nombre son obligatorios" },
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

    const socio = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        role: true,
      },
    });

    if (!socio || socio.role !== "SOCIO") {
      return NextResponse.json(
        { error: "Socio no encontrado" },
        { status: 404 }
      );
    }

    const socioExistente = await prisma.user.findFirst({
      where: {
        id: { not: id },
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

    const socioActualizado = await prisma.user.update({
      where: { id },
      data: {
        name,
        accionNumber,
        email: email || null,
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

    return NextResponse.json(socioActualizado);
  } catch (error) {
    console.error("Error al actualizar socio:", error);

    return NextResponse.json(
      { error: "Error al actualizar el socio" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    const socio = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        role: true,
      },
    });

    if (!socio || socio.role !== "SOCIO") {
      return NextResponse.json(
        { error: "Socio no encontrado" },
        { status: 404 }
      );
    }

    // Dar de baja o reactivar socio
    if (typeof body.activo === "boolean") {
      const socioActualizado = await prisma.user.update({
        where: { id },
        data: {
          activo: body.activo,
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

      return NextResponse.json({
        message: body.activo
          ? "Socio reactivado correctamente"
          : "Socio dado de baja correctamente",
        socio: socioActualizado,
      });
    }

    // Restablecer contraseña
    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    if (password.length < 8) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 8 caracteres" },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.user.update({
      where: { id },
      data: {
        password: passwordHash,
      },
    });

    return NextResponse.json({
      message: "Contraseña restablecida correctamente",
    });
  } catch (error) {
    console.error("Error al actualizar socio:", error);

    return NextResponse.json(
      { error: "Error al actualizar el socio" },
      { status: 500 }
    );
  }
}
