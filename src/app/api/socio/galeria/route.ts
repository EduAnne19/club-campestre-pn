
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const BUCKET = "galeria-ccpn";
const LIMITE_MAXIMO = 40;

const TIPOS_VALIDOS = ["IMAGEN", "VIDEO", "DOCUMENTO", "AUDIO"] as const;

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user || session.user.role !== "SOCIO") {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const albumId = searchParams.get("albumId")?.trim() || "";

    // Sin albumId, devolver únicamente las tarjetas de álbumes.
    if (!albumId) {
      const albumes = await prisma.albumGaleria.findMany({
        where: {
          deletedAt: null,
          visibleSocios: true,
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          nombre: true,
          descripcion: true,
          createdAt: true,
          portadaPath: true,
        },
      });

      const resultado = await Promise.all(
        albumes.map(async (album) => {
          const [totalArchivos, portada] = await Promise.all([
            prisma.archivoGaleria.count({
              where: {
                albumId: album.id,
                estado: "PUBLICADO",
              },
            }),
            album.portadaPath
              ? supabaseAdmin.storage
                  .from(BUCKET)
                  .createSignedUrl(album.portadaPath, 3600)
              : Promise.resolve({ data: null, error: null }),
          ]);

          return {
            id: album.id,
            nombre: album.nombre,
            descripcion: album.descripcion,
            createdAt: album.createdAt,
            portadaUrl: portada.error ? null : portada.data?.signedUrl ?? null,
            totalArchivos,
          };
        })
      );

      return NextResponse.json(
        { albumes: resultado },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // Verificar que el álbum esté disponible para socios.
    const album = await prisma.albumGaleria.findFirst({
      where: {
        id: albumId,
        deletedAt: null,
        visibleSocios: true,
      },
      select: {
        id: true,
        nombre: true,
      },
    });

    if (!album) {
      return NextResponse.json(
        { error: "El álbum no está disponible." },
        { status: 404 }
      );
    }

    const tipo = searchParams.get("tipo")?.trim() || "";

    if (
      tipo &&
      !TIPOS_VALIDOS.includes(tipo as (typeof TIPOS_VALIDOS)[number])
    ) {
      return NextResponse.json(
        { error: "El tipo de archivo no es válido." },
        { status: 400 }
      );
    }

    const paginaSolicitada = Number(searchParams.get("page") || "1");
    const pagina = Number.isInteger(paginaSolicitada)
      ? Math.max(1, paginaSolicitada)
      : 1;

    const limiteSolicitado = Number(searchParams.get("limit") || "40");
    const limite = Number.isInteger(limiteSolicitado)
      ? Math.min(LIMITE_MAXIMO, Math.max(1, limiteSolicitado))
      : LIMITE_MAXIMO;

    const where = {
      albumId,
      estado: "PUBLICADO" as const,
      ...(tipo ? { tipo: tipo as (typeof TIPOS_VALIDOS)[number] } : {}),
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
          descripcion: true,
          tipo: true,
          storagePath: true,
          createdAt: true,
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
          descripcion: archivo.descripcion,
          tipo: archivo.tipo,
          createdAt: archivo.createdAt,
          url: error ? null : data.signedUrl,
        };
      })
    );

    return NextResponse.json(
      {
        album,
        archivos: archivosConUrl.filter((archivo) => archivo.url !== null),
        total,
        pagina,
        hayMas: pagina * limite < total,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Error al consultar galería del socio:", error);

    return NextResponse.json(
      { error: "No se pudo cargar la galería." },
      { status: 500 }
    );
  }
}
