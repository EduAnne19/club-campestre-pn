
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
  xlsx: [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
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

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No autorizado." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      nombreOriginal?: unknown;
      mimeType?: unknown;
      sizeBytes?: unknown;
      albumId?: unknown;
    };

    if (
      typeof body.nombreOriginal !== "string" ||
      !body.nombreOriginal.trim() ||
      body.nombreOriginal.length > 255
    ) {
      return NextResponse.json(
        { error: "El nombre del archivo no es válido." },
        { status: 400 }
      );
    }

    if (
      typeof body.mimeType !== "string" ||
      !body.mimeType.trim()
    ) {
      return NextResponse.json(
        { error: "El tipo de archivo no es válido." },
        { status: 400 }
      );
    }

    if (
      typeof body.sizeBytes !== "number" ||
      !Number.isSafeInteger(body.sizeBytes) ||
      body.sizeBytes <= 0 ||
      body.sizeBytes > MAX_FILE_SIZE
    ) {
      return NextResponse.json(
        { error: "El archivo debe pesar entre 1 byte y 100 MB." },
        { status: 400 }
      );
    }

    const extension = obtenerExtension(body.nombreOriginal);
    const tipo = obtenerTipoArchivo(body.nombreOriginal);

    if (!tipo || !MIME_PERMITIDOS[extension]) {
      return NextResponse.json(
        { error: "El formato del archivo no está permitido." },
        { status: 400 }
      );
    }

    if (!MIME_PERMITIDOS[extension].includes(body.mimeType)) {
      return NextResponse.json(
        { error: "La extensión y el tipo MIME del archivo no coinciden." },
        { status: 400 }
      );
    }

    let albumId: string | null = null;

    if (body.albumId !== undefined && body.albumId !== null && body.albumId !== "") {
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

    const storagePath = `${new Date().getFullYear()}/${randomUUID()}.${extension}`;

    const { data, error } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUploadUrl(storagePath);

    if (error || !data) {
      console.error("Error al generar permiso de subida:", error);

      return NextResponse.json(
        { error: "No se pudo autorizar la subida del archivo." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      token: data.token,
      storagePath,
      tipo,
      extension,
      mimeType: body.mimeType,
      sizeBytes: body.sizeBytes,
      albumId,
    });
  } catch (error) {
    console.error("Error al preparar la subida:", error);

    return NextResponse.json(
      { error: "No se pudo preparar la subida del archivo." },
      { status: 500 }
    );
  }
}
