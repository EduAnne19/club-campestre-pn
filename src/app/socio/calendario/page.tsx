
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Calendario from "@/components/calendario/calendario";

export const dynamic = "force-dynamic";

export default async function CalendarioSocioPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  if (session.user.role !== "SOCIO") {
    redirect("/admin");
  }

  if (!session.user.accionNumber) {
    redirect("/login");
  }

  const socio = await prisma.user.findUnique({
    where: {
      accionNumber: session.user.accionNumber,
    },
    select: {
      id: true,
    },
  });

  if (!socio) {
    redirect("/login");
  }

  const [reservasDB, bloqueos] = await Promise.all([
    prisma.reserva.findMany({
      select: {
        id: true,
        fecha: true,
        tipo: true,
        lugar: true,
        horario: true,
        userId: true,
      },
      orderBy: {
        fecha: "asc",
      },
    }),

    prisma.bloqueoFecha.findMany({
      where: {
        activo: true,
      },
      select: {
        id: true,
        fecha: true,
        area: true,
        motivo: true,
        activo: true,
      },
      orderBy: {
        fecha: "asc",
      },
    }),
  ]);

  const reservas = reservasDB.map((reserva) => ({
    id: reserva.id,
    fecha: reserva.fecha,
    tipo: reserva.tipo,
    lugar: reserva.lugar,
    horario: reserva.horario,
    esPropia: reserva.userId === socio.id,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Calendario del club
        </h1>

        <p className="mt-1 text-sm text-gray-600">
          Consulta las reservas y fechas bloqueadas de las instalaciones
          del Club Campestre.
        </p>
      </div>

      <Calendario
        reservas={reservas}
        bloqueos={bloqueos}
        esAdmin={false}
      />
    </div>
  );
}
