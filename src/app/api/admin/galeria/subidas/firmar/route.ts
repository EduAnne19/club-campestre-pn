import { randomUUID } from "crypto";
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

const MIME_PERMITIDOS: Record<string, string[]> = {
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  webp: ["image/webp"],
  gif: ["image/gif"],
  mp4: ["video/mp4"],
  webm: ["video/webm"],
  mov: ["video/quicktime"],
  pdf: ["application/pdf"],
  doc: ["application/msword"],
  docx: [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  xls: ["application/vnd.ms-excel"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  ppt: ["application/vnd.ms-powerpoint"],
  pptx: [
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ],
  mp3: ["audio/mpeg"],
  wav: ["audio/wav", "audio/x-wav"],
  ogg: ["audio/ogg"],
  m4a: ["audio/mp4"],
};

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No tienes permisos para subir archivos." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const nombreOriginal =
      typeof body.nombreOriginal === "string"
        ? body.nombreOriginal.trim()
        : "";

    const mimeType =
      typeof body.mimeType === "string" ? body.mimeType.trim() : "";

    const sizeBytes = Number(body.sizeBytes);

    if (!nombreOriginal || nombreOriginal.length > 255) {
      return NextResponse.json(
        { error: "El nombre del archivo no es válido." },
        { status: 400 }
      );
    }

    if (!Number.isSafeInteger(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "El archivo debe pesar entre 1 byte y 100 MB." },
        { status: 400 }
      );
    }

    if (!mimeType) {
      return NextResponse.json(
        { error: "No se pudo identificar el formato del archivo." },
        { status: 400 }
      );
    }

    const extension = obtenerExtension(nombreOriginal);
    const tipo = obtenerTipoArchivo(nombreOriginal);

    if (!tipo || !MIME_PERMITIDOS[extension]) {
      return NextResponse.json(
        { error: "El formato del archivo no está permitido." },
        { status: 400 }
      );
    }

    if (!MIME_PERMITIDOS[extension].includes(mimeType)) {
      return NextResponse.json(
        { error: "El tipo MIME no coincide con la extensión del archivo." },
        { status: 400 }
      );
    }

    if (typeof body.albumId !== "string" || !body.albumId.trim()) {
      return NextResponse.json(
        { error: "Debes seleccionar un álbum para subir los archivos." },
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

    const storagePath = `${new Date().getFullYear()}/${randomUUID()}.${extension}`;

    const { data, error } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUploadUrl(storagePath);

    if (error || !data) {
      console.error("Error al generar URL de subida:", error);

      return NextResponse.json(
        { error: "No se pudo preparar la subida del archivo." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      token: data.token,
      storagePath,
      tipo,
      extension,
      mimeType,
      sizeBytes,
      albumId: album.id,
    });
  } catch (error) {
    console.error("Error al firmar subida:", error);

    return NextResponse.json(
      { error: "Ocurrió un error al preparar la subida." },
      { status: 500 }
    );
  }
}