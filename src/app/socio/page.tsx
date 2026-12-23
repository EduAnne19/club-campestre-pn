
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  CalendarDays,
  CalendarCheck,
  Clock,
  Images,
  UserRound,
  ArrowRight,
} from "lucide-react";

export default async function SocioPage() {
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
      id: true,
      name: true,
      email: true,
      accionNumber: true,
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

  const reservasAnteriores = socio.reservas.filter(
    (reserva) => new Date(reserva.fecha) < hoy
  );

  const proximaReserva = reservasProximas[0];

  const formatoFecha = (fecha: Date) =>
    new Intl.DateTimeFormat("es-MX", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(fecha);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* BIENVENIDA */}

      <section className="overflow-hidden rounded-3xl bg-emerald-900 p-8 text-white shadow-lg">
        <p className="mb-2 text-sm font-medium text-emerald-200">
          PORTAL DEL SOCIO
        </p>

        <h1 className="text-3xl font-bold md:text-4xl">
          ¡Bienvenido, {socio.name}!
        </h1>

        <p className="mt-3 max-w-2xl text-emerald-100">
          Consulta tus reservas y mantente informado sobre las
          actividades del Club Campestre PN.
        </p>

        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          <span className="rounded-xl bg-white/10 px-4 py-2">
            Número de acción: {socio.accionNumber}
          </span>

          {socio.email && (
            <span className="rounded-xl bg-white/10 px-4 py-2">
              {socio.email}
            </span>
          )}
        </div>
      </section>

      {/* RESUMEN */}

      <section>
        <h2 className="mb-4 text-xl font-bold text-gray-800">
          Resumen de mis reservas
        </h2>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="font-medium text-gray-500">
                Próximas reservas
              </p>
              <CalendarCheck className="text-emerald-700" size={25} />
            </div>

            <p className="mt-4 text-4xl font-bold text-emerald-800">
              {reservasProximas.length}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="font-medium text-gray-500">
                Historial
              </p>
              <Clock className="text-cyan-700" size={25} />
            </div>

            <p className="mt-4 text-4xl font-bold text-cyan-800">
              {reservasAnteriores.length}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="font-medium text-gray-500">
                Total de reservas
              </p>
              <CalendarDays className="text-orange-600" size={25} />
            </div>

            <p className="mt-4 text-4xl font-bold text-orange-700">
              {socio.reservas.length}
            </p>
          </div>
        </div>
      </section>

      {/* PRÓXIMA RESERVA */}

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">
            Mi próxima reserva
          </h2>

          <CalendarDays className="text-emerald-700" size={25} />
        </div>

        {proximaReserva ? (
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-5">
            <p className="text-sm font-medium text-emerald-700">
              {proximaReserva.tipo === "SALON" ? "Salón" : "Palapa"}
            </p>

            <h3 className="mt-1 text-2xl font-bold text-gray-800">
              {proximaReserva.lugar}
            </h3>

            <div className="mt-4 grid gap-3 text-sm text-gray-600 sm:grid-cols-2">
              <p>
                <strong>Fecha:</strong>{" "}
                {formatoFecha(proximaReserva.fecha)}
              </p>

              <p>
                <strong>Horario:</strong>{" "}
                {proximaReserva.horario.replace("_", " a ")}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-gray-50 p-6 text-center">
            <CalendarDays
              className="mx-auto mb-3 text-gray-400"
              size={35}
            />

            <p className="font-medium text-gray-700">
              No tienes reservas próximas.
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Cuando administración registre una reserva,
              aparecerá aquí.
            </p>
          </div>
        )}

        <Link
          href="/socio/reservas"
          className="mt-5 inline-flex items-center gap-2 font-semibold text-emerald-700 hover:underline"
        >
          Consultar mis reservas
          <ArrowRight size={17} />
        </Link>
      </section>

      {/* ACCESOS RÁPIDOS */}

      <section>
        <h2 className="mb-4 text-xl font-bold text-gray-800">
          Explora el club
        </h2>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <Link
            href="/socio/calendario"
            className="group rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
          >
            <CalendarDays
              className="mb-4 text-emerald-700"
              size={30}
            />

            <h3 className="font-bold text-gray-800">
              Calendario
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Consulta fechas, actividades y disponibilidad.
            </p>

            <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
              Consultar <ArrowRight size={16} />
            </span>
          </Link>

          <Link
            href="/socio/reservas"
            className="group rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
          >
            <UserRound
              className="mb-4 text-emerald-700"
              size={30}
            />

            <h3 className="font-bold text-gray-800">
              Mis reservas
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Consulta tus próximas reservas y tu historial.
            </p>

            <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
              Consultar <ArrowRight size={16} />
            </span>
          </Link>

          <Link
            href="/socio/galeria"
            className="group rounded-2xl bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
          >
            <Images
              className="mb-4 text-emerald-700"
              size={30}
            />

            <h3 className="font-bold text-gray-800">
              Galería
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Disfruta las fotografías y videos del club.
            </p>

            <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
              Explorar <ArrowRight size={16} />
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
