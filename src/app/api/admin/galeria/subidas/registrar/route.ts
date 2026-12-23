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
  try {
    const session = await getServerSession(authOptions);

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No tienes permisos para registrar archivos." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as DatosRegistro;

    const storagePath =
      typeof body.storagePath === "string" ? body.storagePath.trim() : "";
    const nombre = typeof body.nombre === "string" ? body.nombre.trim() : "";
    const nombreOriginal =
      typeof body.nombreOriginal === "string"
        ? body.nombreOriginal.trim()
        : "";
    const descripcion =
      typeof body.descripcion === "string"
        ? body.descripcion.trim()
        : null;
    const mimeType =
      typeof body.mimeType === "string" ? body.mimeType.trim() : "";
    const sizeBytes = Number(body.sizeBytes);

    if (!storagePath || !nombre || nombre.length > 150) {
      return NextResponse.json(
        { error: "El nombre o la ruta del archivo no son válidos." },
        { status: 400 }
      );
    }

    if (!nombreOriginal || nombreOriginal.length > 255 || !mimeType) {
      return NextResponse.json(
        { error: "Los datos originales del archivo no son válidos." },
        { status: 400 }
      );
    }

    if (
      !Number.isSafeInteger(sizeBytes) ||
      sizeBytes <= 0 ||
      sizeBytes > MAX_FILE_SIZE
    ) {
      return NextResponse.json(
        { error: "El tamaño del archivo no es válido." },
        { status: 400 }
      );
    }

    if (descripcion && descripcion.length > 1000) {
      return NextResponse.json(
        { error: "La descripción no puede superar 1000 caracteres." },
        { status: 400 }
      );
    }

    if (typeof body.albumId !== "string" || !body.albumId.trim()) {
      return NextResponse.json(
        { error: "Debes seleccionar un álbum para registrar el archivo." },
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

    const partesRuta = storagePath.split("/");
    const anio = partesRuta[0];
    const nombreStorage = partesRuta[1];

    if (
      partesRuta.length !== 2 ||
      !/^\d{4}$/.test(anio) ||
      !nombreStorage ||
      !/^[0-9a-f-]{36}\.[a-z0-9]+$/i.test(nombreStorage)
    ) {
      return NextResponse.json(
        { error: "La ruta del archivo no es válida." },
        { status: 400 }
      );
    }

    const extension = obtenerExtension(nombreOriginal);
    const tipo = obtenerTipoArchivo(nombreOriginal);

    if (!tipo || !nombreStorage.toLowerCase().endsWith(`.${extension}`)) {
      return NextResponse.json(
        { error: "El formato del archivo no es válido." },
        { status: 400 }
      );
    }

    const { data: objetos, error: errorStorage } = await supabaseAdmin.storage
      .from(BUCKET)
      .list(anio, {
        search: nombreStorage,
        limit: 100,
      });

    if (errorStorage) {
      console.error("Error al verificar archivo en Storage:", errorStorage);

      return NextResponse.json(
        { error: "No se pudo verificar el archivo almacenado." },
        { status: 500 }
      );
    }

    const objeto = objetos?.find((item) => item.name === nombreStorage);

    if (!objeto) {
      return NextResponse.json(
        { error: "No se encontró el archivo en el almacenamiento." },
        { status: 404 }
      );
    }

    const metadata = objeto.metadata as
      | { size?: number; mimetype?: string }
      | null;

    if (
      !metadata ||
      Number(metadata.size) !== sizeBytes ||
      metadata.mimetype !== mimeType
    ) {
      return NextResponse.json(
        { error: "Los datos del archivo no coinciden con el archivo subido." },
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
      where: { accionNumber },
      select: { id: true },
    });

    if (!administrador) {
      return NextResponse.json(
        { error: "No se encontró al administrador." },
        { status: 404 }
      );
    }

    try {
      const archivo = await prisma.archivoGaleria.create({
        data: {
          nombre,
          nombreOriginal,
          descripcion: descripcion || null,
          tipo,
          mimeType,
          extension,
          sizeBytes: BigInt(sizeBytes),
          storagePath,
          albumId: album.id,
          subidoPorId: administrador.id,
          estado: "PUBLICADO",
        },
        select: {
          id: true,
          nombre: true,
          tipo: true,
          estado: true,
          albumId: true,
          createdAt: true,
        },
      });

      return NextResponse.json({ archivo }, { status: 201 });
    } catch (error) {
      await supabaseAdmin.storage.from(BUCKET).remove([storagePath]);

      console.error("Error al registrar archivo en Prisma:", error);

      return NextResponse.json(
        { error: "No se pudo registrar el archivo en la base de datos." },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error al registrar subida:", error);

    return NextResponse.json(
      { error: "Ocurrió un error al registrar el archivo." },
      { status: 500 }
    );
  }
}