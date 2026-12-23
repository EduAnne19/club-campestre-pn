
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { CalendarDays, Clock, MapPin, CalendarCheck } from "lucide-react";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function SocioReservasPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  if (session.user.role !== "SOCIO") {
    redirect("/admin");
  }

  const socio = await prisma.user.findUnique({
    where: {
      accionNumber: session.user.accionNumber,
    },
    select: {
      reservas: {
        orderBy: {
          fecha: "asc",
        },
      },
    },
  });

  if (!socio) {
    redirect("/login");
  }

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const reservasProximas = socio.reservas.filter(
    (reserva) => new Date(reserva.fecha) >= hoy
  );

  const historial = socio.reservas.filter(
    (reserva) => new Date(reserva.fecha) < hoy
  );

  const formatoFecha = (fecha: Date) =>
    new Intl.DateTimeFormat("es-MX", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(fecha);

  const formatoHorario = (horario: string) => {
    const horarios: Record<string, string> = {
      OCHO_UNA: "8:00 PM – 1:00 AM",
      NUEVE_DOS: "9:00 PM – 2:00 AM",
      CUATRO_NUEVE: "4:00 PM – 9:00 PM",
      CINCO_DIEZ: "5:00 PM – 10:00 PM",
    };

    return horarios[horario] ?? horario;
  };

  const TarjetaReserva = ({
    reserva,
    anterior = false,
  }: {
    reserva: (typeof socio.reservas)[number];
    anterior?: boolean;
  }) => (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-sm ${
        anterior ? "border-gray-200" : "border-emerald-100"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-sm font-medium text-emerald-700">
            {reserva.tipo === "SALON" ? "Salón" : "Palapa"}
          </span>
          <h3 className="mt-1 text-xl font-bold text-gray-800">
            {reserva.lugar}
          </h3>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            anterior
              ? "bg-gray-100 text-gray-600"
              : "bg-emerald-100 text-emerald-800"
          }`}
        >
          {anterior ? "Finalizada" : "Próxima"}
        </span>
      </div>

      <div className="mt-5 grid gap-3 text-sm text-gray-600 sm:grid-cols-2">
        <p className="flex items-center gap-2">
          <CalendarDays size={18} className="text-emerald-700" />
          {formatoFecha(reserva.fecha)}
        </p>

        <p className="flex items-center gap-2">
          <Clock size={18} className="text-emerald-700" />
          {formatoHorario(reserva.horario)}
        </p>

        <p className="flex items-center gap-2">
          <MapPin size={18} className="text-emerald-700" />
          {reserva.lugar}
        </p>
      </div>
    </article>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-emerald-900">
          Mis reservas
        </h1>
        <p className="mt-2 text-gray-600">
          Consulta las reservas registradas por la administración del club.
        </p>
      </header>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">
            Próximas reservas
          </h2>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-800">
            {reservasProximas.length}
          </span>
        </div>

        {reservasProximas.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {reservasProximas.map((reserva) => (
              <TarjetaReserva key={reserva.id} reserva={reserva} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
            <CalendarCheck
              size={38}
              className="mx-auto mb-3 text-gray-400"
            />
            <p className="font-semibold text-gray-700">
              No tienes reservas próximas.
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Cuando administración registre una reserva, aparecerá aquí.
            </p>
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">
            Historial de reservas
          </h2>
          <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold text-gray-700">
            {historial.length}
          </span>
        </div>

        {historial.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {historial.map((reserva) => (
              <TarjetaReserva
                key={reserva.id}
                reserva={reserva}
                anterior
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
            <p className="text-gray-600">
              Todavía no tienes reservas anteriores.
            </p>
          </div>
        )}
      </section>

      <div className="text-sm text-gray-500">
        Las reservas son registradas y administradas por el personal del club.
      </div>

      <Link
        href="/socio"
        className="inline-block text-sm font-semibold text-emerald-700 hover:underline"
      >
        Volver al inicio
      </Link>
    </div>
  );
}
