
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase/server";

const BUCKET = "galeria-ccpn";

function obtenerIds(body: any): string[] {
  return Array.isArray(body.ids)
    ? Array.from(
        new Set<string>(
          body.ids.filter(
            (id: unknown): id is string =>
              typeof id === "string" && id.trim().length > 0
          )
        )
      )
    : [];
}

async function verificarAdmin() {
  const session = await getServerSession(authOptions);
  return !!session && session.user.role === "ADMIN";
}

// PUBLICAR, OCULTAR O MOVER ARCHIVOS
export async function PATCH(request: Request) {
  try {
    if (!(await verificarAdmin())) {
      return NextResponse.json(
        { error: "No autorizado." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const ids = obtenerIds(body);

    if (ids.length === 0) {
      return NextResponse.json(
        { error: "Selecciona al menos un archivo." },
        { status: 400 }
      );
    }

    if (ids.length > 100) {
      return NextResponse.json(
        { error: "Puedes seleccionar hasta 100 archivos por operación." },
        { status: 400 }
      );
    }

    if (body.action === "estado") {
      const estado = body.estado;

      if (!["PUBLICADO", "OCULTO"].includes(estado)) {
        return NextResponse.json(
          { error: "El estado indicado no es válido." },
          { status: 400 }
        );
      }

      const resultado = await prisma.archivoGaleria.updateMany({
        where: { id: { in: ids } },
        data: { estado },
      });

      return NextResponse.json({
        mensaje: "Estado actualizado correctamente.",
        actualizados: resultado.count,
      });
    }

    if (body.action === "mover") {
      const albumId =
        typeof body.albumId === "string" && body.albumId.trim()
          ? body.albumId.trim()
          : null;

      if (albumId) {
        const album = await prisma.albumGaleria.findFirst({
          where: {
            id: albumId,
            deletedAt: null,
          },
          select: { id: true },
        });

        if (!album) {
          return NextResponse.json(
            {
              error:
                "El álbum seleccionado no existe o está en la papelera.",
            },
            { status: 404 }
          );
        }
      }

      const resultado = await prisma.archivoGaleria.updateMany({
        where: { id: { in: ids } },
        data: { albumId },
      });

      return NextResponse.json({
        mensaje: "Archivos movidos correctamente.",
        actualizados: resultado.count,
      });
    }

    return NextResponse.json(
      { error: "La operación solicitada no es válida." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error en operación múltiple de galería:", error);

    return NextResponse.json(
      { error: "Ocurrió un error al actualizar los archivos." },
      { status: 500 }
    );
  }
}

// ELIMINAR VARIOS ARCHIVOS DEFINITIVAMENTE
export async function DELETE(request: Request) {
  try {
    if (!(await verificarAdmin())) {
      return NextResponse.json(
        { error: "No autorizado." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const ids = obtenerIds(body);

    if (ids.length === 0) {
      return NextResponse.json(
        { error: "Selecciona al menos un archivo." },
        { status: 400 }
      );
    }

    if (ids.length > 100) {
      return NextResponse.json(
        { error: "Puedes eliminar hasta 100 archivos por operación." },
        { status: 400 }
      );
    }

    // Comprobar que todos los archivos existan.
    const archivos = await prisma.archivoGaleria.findMany({
      where: {
        id: { in: ids },
      },
      select: {
        id: true,
        storagePath: true,
      },
    });

    if (archivos.length !== ids.length) {
      return NextResponse.json(
        {
          error:
            "Uno o más archivos ya no existen. Actualiza la galería e inténtalo nuevamente.",
        },
        { status: 404 }
      );
    }

    const rutas = archivos.map((archivo) => archivo.storagePath);

    // Eliminar los archivos físicos de Supabase Storage.
    const { error: errorStorage } = await supabaseAdmin.storage
      .from(BUCKET)
      .remove(rutas);

    if (errorStorage) {
      console.error(
        "Error al eliminar archivos de Supabase:",
        errorStorage
      );

      return NextResponse.json(
        {
          error:
            "No se pudieron eliminar los archivos del almacenamiento. Los registros se conservaron.",
        },
        { status: 500 }
      );
    }

    // Limpiar portadas que apunten a imágenes eliminadas
    // y eliminar los registros de la base de datos.
    await prisma.$transaction([
      prisma.albumGaleria.updateMany({
        where: {
          portadaPath: { in: rutas },
        },
        data: {
          portadaPath: null,
        },
      }),
      prisma.archivoGaleria.deleteMany({
        where: {
          id: { in: ids },
        },
      }),
    ]);

    return NextResponse.json({
      mensaje: "Archivos eliminados definitivamente.",
      eliminados: archivos.length,
    });
  } catch (error) {
    console.error(
      "Error al eliminar archivos en lote:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Ocurrió un error al eliminar los archivos seleccionados.",
      },
      { status: 500 }
    );
  }
}
