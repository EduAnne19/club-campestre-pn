
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    const { data: buckets, error } =
      await supabaseAdmin.storage.listBuckets();

    if (error) {
      console.error("Error al consultar Storage:", error);

      return NextResponse.json(
        { error: "No se pudo conectar con Supabase Storage" },
        { status: 500 }
      );
    }

    const bucket = buckets.find(
      (item) => item.name === "galeria-ccpn"
    );

    if (!bucket) {
      return NextResponse.json(
        {
          conectado: true,
          bucketEncontrado: false,
          mensaje: "Conexión correcta, pero no se encontró el bucket galeria-ccpn",
        }
      );
    }

    return NextResponse.json({
      conectado: true,
      bucketEncontrado: true,
      bucket: bucket.name,
      publico: bucket.public,
      mensaje: "Conexión con Supabase Storage exitosa",
    });

  } catch (error) {
    console.error("Error al verificar Storage:", error);

    return NextResponse.json(
      { error: "Error interno al verificar Storage" },
      { status: 500 }
    );
  }
}
