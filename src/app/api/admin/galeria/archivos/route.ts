
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase/server";

const BUCKET = "galeria-ccpn";

const TIPOS_VALIDOS = ["IMAGEN", "VIDEO", "DOCUMENTO", "AUDIO"] as const;

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No autorizado." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);

    const albumId = searchParams.get("albumId")?.trim() || "";
    const busqueda = searchParams.get("q")?.trim() || "";
    const tipo = searchParams.get("tipo")?.trim() || "";

    const paginaSolicitada = Number(searchParams.get("page") || "1");
    const pagina = Number.isInteger(paginaSolicitada)
      ? Math.max(1, paginaSolicitada)
      : 1;

    const limiteSolicitado = Number(searchParams.get("limit") || "40");
    const limite = Number.isInteger(limiteSolicitado)
      ? Math.min(40, Math.max(1, limiteSolicitado))
      : 40;

    if (tipo && !TIPOS_VALIDOS.includes(tipo as (typeof TIPOS_VALIDOS)[number])) {
      return NextResponse.json(
        { error: "El tipo de archivo no es válido." },
        { status: 400 }
      );
    }

    // Sin álbum ni búsqueda, no se descargan todos los archivos.
    if (!albumId && !busqueda) {
      return NextResponse.json({
        archivos: [],
        total: 0,
        pagina,
        hayMas: false,
      });
    }

    const where = {
      ...(albumId ? { albumId } : {}),
      ...(tipo ? { tipo: tipo as (typeof TIPOS_VALIDOS)[number] } : {}),
      ...(busqueda
        ? {
            OR: [
              { nombre: { contains: busqueda, mode: "insensitive" as const } },
              {
                nombreOriginal: {
                  contains: busqueda,
                  mode: "insensitive" as const,
                },
              },
              {
                descripcion: {
                  contains: busqueda,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const [archivos, total] = await Promise.all([
      prisma.archivoGaleria.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (pagina - 1) * limite,
        take: limite,
        select: {
          id: true,
          nombre: true,
          nombreOriginal: true,
          descripcion: true,
          tipo: true,
          mimeType: true,
          extension: true,
          sizeBytes: true,
          storagePath: true,
          estado: true,
          createdAt: true,
          album: {
            select: {
              id: true,
              nombre: true,
            },
          },
        },
      }),
      prisma.archivoGaleria.count({ where }),
    ]);

    const archivosConUrl = await Promise.all(
      archivos.map(async (archivo) => {
        const { data, error } = await supabaseAdmin.storage
          .from(BUCKET)
          .createSignedUrl(archivo.storagePath, 3600);

        return {
          id: archivo.id,
          nombre: archivo.nombre,
          nombreOriginal: archivo.nombreOriginal,
          descripcion: archivo.descripcion,
          tipo: archivo.tipo,
          mimeType: archivo.mimeType,
          extension: archivo.extension,
          sizeBytes: archivo.sizeBytes.toString(),
          estado: archivo.estado,
          createdAt: archivo.createdAt,
          album: archivo.album,
          url: error ? null : data.signedUrl,
        };
      })
    );

    return NextResponse.json(
      {
        archivos: archivosConUrl,
        total,
        pagina,
        hayMas: pagina * limite < total,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Error al consultar archivos de galería:", error);

    return NextResponse.json(
      { error: "No se pudieron consultar los archivos." },
      { status: 500 }
    );
  }
}
