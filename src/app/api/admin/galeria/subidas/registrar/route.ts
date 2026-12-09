
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase/server";
import {
  MAX_FILE_SIZE,
  obtenerExtension,
  obtenerTipoArchivo,
} from "@/lib/galeria/archivos";

const BUCKET = "galeria-ccpn";

interface DatosRegistro {
  storagePath?: unknown;
  nombre?: unknown;
  nombreOriginal?: unknown;
  descripcion?: unknown;
  mimeType?: unknown;
  sizeBytes?: unknown;
  albumId?: unknown;
}

export async function POST(request: Request) {
  let storagePath: string | null = null;

  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No autorizado." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as DatosRegistro;

    if (
      typeof body.storagePath !== "string" ||
      typeof body.nombre !== "string" ||
      typeof body.nombreOriginal !== "string" ||
      typeof body.mimeType !== "string" ||
      typeof body.sizeBytes !== "number" ||
      !Number.isSafeInteger(body.sizeBytes) ||
      body.sizeBytes <= 0 ||
      body.sizeBytes > MAX_FILE_SIZE
    ) {
      return NextResponse.json(
        { error: "Los datos del archivo no son válidos." },
        { status: 400 }
      );
    }

    const nombre = body.nombre.trim();
    const nombreOriginal = body.nombreOriginal.trim();
    const mimeType = body.mimeType.trim();

    if (
      !nombre ||
      nombre.length > 150 ||
      !nombreOriginal ||
      nombreOriginal.length > 255 ||
      !mimeType
    ) {
      return NextResponse.json(
        { error: "El nombre o tipo de archivo no es válido." },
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

    if (descripcion && descripcion.length > 1000) {
      return NextResponse.json(
        { error: "La descripción no puede superar los 1000 caracteres." },
        { status: 400 }
      );
    }

    storagePath = body.storagePath;

    const partesRuta = storagePath.split("/");
    const extension = obtenerExtension(nombreOriginal);
    const tipo = obtenerTipoArchivo(nombreOriginal);

    if (
      partesRuta.length !== 2 ||
      !/^\d{4}$/.test(partesRuta[0]) ||
      !/^[0-9a-f-]{36}\.[a-z0-9]+$/i.test(partesRuta[1]) ||
      !tipo ||
      !storagePath.endsWith(`.${extension}`)
    ) {
      return NextResponse.json(
        { error: "La ruta o el formato del archivo no son válidos." },
        { status: 400 }
      );
    }

    const { data: archivosStorage, error: errorStorage } =
      await supabaseAdmin.storage
        .from(BUCKET)
        .list(partesRuta[0], {
          search: partesRuta[1],
          limit: 100,
        });

    if (errorStorage) {
      console.error("Error al verificar archivo en Storage:", errorStorage);

      return NextResponse.json(
        { error: "No se pudo verificar el archivo subido." },
        { status: 500 }
      );
    }

    const archivoStorage = archivosStorage.find(
      (archivo) => archivo.name === partesRuta[1]
    );

    if (!archivoStorage) {
      return NextResponse.json(
        { error: "El archivo no existe en el almacenamiento." },
        { status: 400 }
      );
    }

    const metadata = archivoStorage.metadata;
    const tamanoStorage = Number(metadata?.size);
    const mimeStorage = metadata?.mimetype;

    if (
      !Number.isSafeInteger(tamanoStorage) ||
      tamanoStorage !== body.sizeBytes ||
      tamanoStorage > MAX_FILE_SIZE ||
      mimeStorage !== mimeType
    ) {
      return NextResponse.json(
        { error: "Los datos del archivo no coinciden con el almacenamiento." },
        { status: 400 }
      );
    }

    let albumId: string | null = null;

    if (
      body.albumId !== undefined &&
      body.albumId !== null &&
      body.albumId !== ""
    ) {
      if (typeof body.albumId !== "string") {
        return NextResponse.json(
          { error: "El álbum seleccionado no es válido." },
          { status: 400 }
        );
      }

      const album = await prisma.albumGaleria.findUnique({
        where: { id: body.albumId },
        select: { id: true },
      });

      if (!album) {
        return NextResponse.json(
          { error: "El álbum seleccionado no existe." },
          { status: 404 }
        );
      }

      albumId = album.id;
    }

    const administrador = await prisma.user.findUnique({
      where: {
        accionNumber: session.user.accionNumber,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!administrador || administrador.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No se pudo verificar al administrador." },
        { status: 401 }
      );
    }

    try {
      const archivo = await prisma.archivoGaleria.create({
        data: {
          nombre,
          nombreOriginal,
          descripcion,
          tipo,
          mimeType,
          extension,
          sizeBytes: BigInt(body.sizeBytes),
          storagePath,
          albumId,
          subidoPorId: administrador.id,
          estado: "PUBLICADO",
        },
        select: {
          id: true,
          nombre: true,
          nombreOriginal: true,
          tipo: true,
          albumId: true,
          estado: true,
          createdAt: true,
        },
      });

      return NextResponse.json(archivo, { status: 201 });
    } catch (error) {
      console.error("Error al guardar archivo en Prisma:", error);

      const { error: errorEliminar } = await supabaseAdmin.storage
        .from(BUCKET)
        .remove([storagePath]);

      if (errorEliminar) {
        console.error("No se pudo eliminar el archivo huérfano:", errorEliminar);
      }

      return NextResponse.json(
        { error: "No se pudo registrar el archivo en la base de datos." },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error al registrar archivo:", error);

    return NextResponse.json(
      { error: "No se pudo registrar el archivo." },
      { status: 500 }
    );
  }
}
