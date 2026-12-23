
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase/server";

const BUCKET = "galeria-ccpn";

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

// EDITAR ARCHIVO O CAMBIAR SU ESTADO
export async function PATCH(
  request: Request,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No tienes autorización." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    const archivoExistente = await prisma.archivoGaleria.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!archivoExistente) {
      return NextResponse.json(
        { error: "El archivo no existe." },
        { status: 404 }
      );
    }

    if (body.estado !== undefined) {
      if (!["PUBLICADO", "OCULTO"].includes(body.estado)) {
        return NextResponse.json(
          { error: "El estado indicado no es válido." },
          { status: 400 }
        );
      }

      const archivoActualizado = await prisma.archivoGaleria.update({
        where: { id },
        data: {
          estado: body.estado,
        },
        select: {
          id: true,
          nombre: true,
          estado: true,
        },
      });

      return NextResponse.json({
        mensaje: "Estado actualizado correctamente.",
        archivo: archivoActualizado,
      });
    }

    const nombre =
      typeof body.nombre === "string" ? body.nombre.trim() : "";

    const descripcion =
      typeof body.descripcion === "string"
        ? body.descripcion.trim()
        : null;

    const albumId =
      typeof body.albumId === "string" && body.albumId.trim()
        ? body.albumId.trim()
        : null;

    if (!nombre || nombre.length > 150) {
      return NextResponse.json(
        {
          error:
            "El nombre es obligatorio y debe tener máximo 150 caracteres.",
        },
        { status: 400 }
      );
    }

    if (descripcion && descripcion.length > 500) {
      return NextResponse.json(
        { error: "La descripción no puede superar los 500 caracteres." },
        { status: 400 }
      );
    }

    if (albumId) {
      const album = await prisma.albumGaleria.findUnique({
        where: { id: albumId },
        select: { id: true },
      });

      if (!album) {
        return NextResponse.json(
          { error: "El álbum seleccionado no existe." },
          { status: 404 }
        );
      }
    }

    const archivoActualizado = await prisma.archivoGaleria.update({
      where: { id },
      data: {
        nombre,
        descripcion: descripcion || null,
        albumId,
      },
      select: {
        id: true,
        nombre: true,
        descripcion: true,
        albumId: true,
      },
    });

    return NextResponse.json({
      mensaje: "Archivo actualizado correctamente.",
      archivo: archivoActualizado,
    });
  } catch (error) {
    console.error("Error al actualizar archivo de galería:", error);

    return NextResponse.json(
      { error: "Ocurrió un error al actualizar el archivo." },
      { status: 500 }
    );
  }
}

// ELIMINAR ARCHIVO DEFINITIVAMENTE
export async function DELETE(
  _request: Request,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No tienes autorización." },
        { status: 401 }
      );
    }

    const { id } = await params;

    const archivo = await prisma.archivoGaleria.findUnique({
      where: { id },
      select: {
        id: true,
        nombre: true,
        storagePath: true,
      },
    });

    if (!archivo) {
      return NextResponse.json(
        { error: "El archivo no existe." },
        { status: 404 }
      );
    }

    const { error: errorStorage } = await supabaseAdmin.storage
      .from(BUCKET)
      .remove([archivo.storagePath]);

    if (errorStorage) {
      console.error("Error al eliminar archivo de Supabase:", errorStorage);

      return NextResponse.json(
        { error: "No se pudo eliminar el archivo del almacenamiento." },
        { status: 500 }
      );
    }

    await prisma.archivoGaleria.delete({
      where: { id },
    });

    return NextResponse.json({
      mensaje: "Archivo eliminado correctamente.",
    });
  } catch (error) {
    console.error("Error al eliminar archivo de galería:", error);

    return NextResponse.json(
      { error: "Ocurrió un error al eliminar el archivo." },
      { status: 500 }
    );
  }
}
