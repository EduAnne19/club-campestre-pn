import { prisma } from "@/lib/prisma";
import ReservasClient from "./reservas-client";

export default async function ReservasPage() {
  const reservas = await prisma.reserva.findMany({
    include: {
      user: true,
    },
    orderBy: {
      fecha: "desc",
    },
  });



return (
  <ReservasClient reservas={reservas} />
);
}