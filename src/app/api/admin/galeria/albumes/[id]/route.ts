
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const BUCKET = "galeria-ccpn";

interface Params {
  params: Promise<{ id: string }>;
}

async function verificarAdmin() {
  const session = await getServerSession(authOptions);

  return !!session && session.user.role === "ADMIN";
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    if (!(await verificarAdmin())) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    const album = await prisma.albumGaleria.findUnique({
      where: { id },
      select: { id: true, deletedAt: true },
    });

    if (!album) {
      return NextResponse.json(
        { error: "No se encontró el álbum." },
        { status: 404 }
      );
    }

    // Restaurar álbum.
    if (body.action === "restore") {
      if (!album.deletedAt) {
        return NextResponse.json(
          { error: "El álbum ya está activo." },
          { status: 400 }
        );
      }

      const restaurado = await prisma.albumGaleria.update({
        where: { id },
        data: { deletedAt: null },
      });

      return NextResponse.json({
        message: "Álbum restaurado correctamente.",
        album: restaurado,
      });
    }

    // Enviar álbum a papelera.
    if (body.action === "trash") {
      if (album.deletedAt) {
        return NextResponse.json(
          { error: "El álbum ya está en la papelera." },
          { status: 400 }
        );
      }

      await prisma.albumGaleria.update({
        where: { id },
        data: { deletedAt: new Date() },
      });

      return NextResponse.json({
        message: "Álbum enviado a la papelera.",
      });
    }

    if (album.deletedAt) {
      return NextResponse.json(
        { error: "Primero debes restaurar el álbum." },
        { status: 400 }
      );
    }

    const data: {
      nombre?: string;
      descripcion?: string | null;
      visibleSocios?: boolean;
      portadaPath?: string | null;
      modifiedAt?: Date;
    } = {};

    if (body.nombre !== undefined) {
      if (
        typeof body.nombre !== "string" ||
        !body.nombre.trim() ||
        body.nombre.trim().length > 100
      ) {
        return NextResponse.json(
          { error: "El nombre no es válido." },
          { status: 400 }
        );
      }

      data.nombre = body.nombre.trim();
    }

    if (body.descripcion !== undefined) {
      if (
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
          ? body.descripcion.trim()
          : "";

      if (descripcion.length > 500) {
        return NextResponse.json(
          { error: "La descripción no puede superar los 500 caracteres." },
          { status: 400 }
        );
      }

      data.descripcion = descripcion || null;
    }

    if (body.visibleSocios !== undefined) {
      if (typeof body.visibleSocios !== "boolean") {
        return NextResponse.json(
          { error: "La visibilidad no es válida." },
          { status: 400 }
        );
      }

      data.visibleSocios = body.visibleSocios;
    }

    if (body.portadaPath !== undefined) {
      if (
        body.portadaPath !== null &&
        typeof body.portadaPath !== "string"
      ) {
        return NextResponse.json(
          { error: "La portada no es válida." },
          { status: 400 }
        );
      }

      if (body.portadaPath !== null) {
        const imagen = await prisma.archivoGaleria.findFirst({
          where: {
            albumId: id,
            storagePath: body.portadaPath,
            tipo: "IMAGEN",
          },
          select: { id: true },
        });

        if (!imagen) {
          return NextResponse.json(
            { error: "La portada debe ser una imagen del álbum." },
            { status: 400 }
          );
        }
      }

      data.portadaPath = body.portadaPath;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "No hay cambios para guardar." },
        { status: 400 }
      );
    }

    data.modifiedAt = new Date();

    const actualizado = await prisma.albumGaleria.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      message: "Álbum actualizado correctamente.",
      album: actualizado,
    });
  } catch (error) {
    console.error("Error al actualizar álbum:", error);

    return NextResponse.json(
      { error: "No se pudo actualizar el álbum." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    if (!(await verificarAdmin())) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id } = await params;

    const album = await prisma.albumGaleria.findUnique({
      where: { id },
      select: {
        id: true,
        deletedAt: true,
        archivos: {
          select: {
            id: true,
            storagePath: true,
          },
        },
      },
    });

    if (!album) {
      return NextResponse.json(
        { error: "No se encontró el álbum." },
        { status: 404 }
      );
    }

    if (!album.deletedAt) {
      return NextResponse.json(
        { error: "Primero debes enviar el álbum a la papelera." },
        { status: 400 }
      );
    }

    // Eliminar archivos del almacenamiento.
    const rutas = album.archivos.map((archivo) => archivo.storagePath);

    if (rutas.length > 0) {
      const { error } = await supabaseAdmin.storage
        .from(BUCKET)
        .remove(rutas);

      if (error) {
        console.error("Error al eliminar archivos de Storage:", error);

        return NextResponse.json(
          { error: "No se pudieron eliminar los archivos del almacenamiento." },
          { status: 500 }
        );
      }
    }

    // Eliminar registros y álbum de la base de datos.
    await prisma.$transaction([
      prisma.archivoGaleria.deleteMany({
        where: { albumId: id },
      }),
      prisma.albumGaleria.delete({
        where: { id },
      }),
    ]);

    return NextResponse.json({
      message: "Álbum eliminado definitivamente.",
    });
  } catch (error) {
    console.error("Error al eliminar álbum definitivamente:", error);

    return NextResponse.json(
      { error: "No se pudo eliminar definitivamente el álbum." },
      { status: 500 }
    );
  }
}
