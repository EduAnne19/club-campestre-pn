import "dotenv/config";

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Iniciando seed...");

  // ------------------------------------------------
  // PASSWORD
  // ------------------------------------------------

  const hashedPassword = await bcrypt.hash("Admin123*", 10);

  // ------------------------------------------------
  // LIMPIAR TABLAS
  // ------------------------------------------------

  await prisma.reserva.deleteMany();

  await prisma.bloqueoFecha.deleteMany();

  await prisma.publicacion.deleteMany();

  await prisma.evento.deleteMany();

  await prisma.user.deleteMany({
    where: {
      role: "SOCIO",
    },
  });

  // ------------------------------------------------
  // ADMINS
  // ------------------------------------------------

  await prisma.user.upsert({
    where: {
      accionNumber: "ADMIN001",
    },

    update: {},

    create: {
      name: "Recepción",
      email: "recepcion@club.com",
      accionNumber: "ADMIN001",
      password: hashedPassword,
      role: "ADMIN",
    },
  });

  await prisma.user.upsert({
    where: {
      accionNumber: "ADMIN002",
    },

    update: {},

    create: {
      name: "Auxiliar Administración",
      email: "auxiliar@club.com",
      accionNumber: "ADMIN002",
      password: hashedPassword,
      role: "ADMIN",
    },
  });

  // ------------------------------------------------
  // SOCIOS
  // ------------------------------------------------

  const socio1 = await prisma.user.create({
    data: {
      name: "Carlos Mendoza",
      email: "carlos@club.com",
      accionNumber: "SOC001",
      password: hashedPassword,
      role: "SOCIO",
    },
  });

  const socio2 = await prisma.user.create({
    data: {
      name: "María González",
      email: "maria@club.com",
      accionNumber: "SOC002",
      password: hashedPassword,
      role: "SOCIO",
    },
  });

  const socio3 = await prisma.user.create({
    data: {
      name: "Roberto Ramírez",
      email: "roberto@club.com",
      accionNumber: "SOC003",
      password: hashedPassword,
      role: "SOCIO",
    },
  });

  // ------------------------------------------------
  // FECHAS
  // ------------------------------------------------

  const hoy = new Date();

  const manana = new Date(hoy);
  manana.setDate(hoy.getDate() + 1);

  const dosDias = new Date(hoy);
  dosDias.setDate(hoy.getDate() + 2);

  const tresDias = new Date(hoy);
  tresDias.setDate(hoy.getDate() + 3);

  // ------------------------------------------------
  // RESERVAS
  // ------------------------------------------------

  // Carlos → Palapa
  await prisma.reserva.create({
    data: {
      fecha: manana,

      tipo: "PALAPA",

      lugar: "PALAPA",

      horario: "CUATRO_NUEVE",

      userId: socio1.id,
    },
  });

  // María → Palapa
  await prisma.reserva.create({
    data: {
      fecha: dosDias,

      tipo: "PALAPA",

      lugar: "PALAPA",

      horario: "CINCO_DIEZ",

      userId: socio2.id,
    },
  });

  // Roberto → Salón Piñata
  await prisma.reserva.create({
    data: {
      fecha: tresDias,

      tipo: "SALON",

      lugar: "SALON_PIÑATA",

      horario: "OCHO_UNA",

      userId: socio3.id,
    },
  });

  // ------------------------------------------------
  // BLOQUEOS
  // ------------------------------------------------

  await prisma.bloqueoFecha.create({
    data: {
      fecha: dosDias,

      area: "PALAPA",

      motivo: "Mantenimiento general",

      activo: true,
    },
  });

  // ------------------------------------------------
  // PUBLICACIONES
  // ------------------------------------------------

  await prisma.publicacion.create({
    data: {
      titulo: "Bienvenidos al nuevo sistema",

      contenido:
        "Ahora puedes realizar reservas digitales desde la plataforma.",
    },
  });

  // ------------------------------------------------
  // EVENTOS
  // ------------------------------------------------

  await prisma.evento.create({
    data: {
      titulo: "Torneo Familiar",

      fecha: tresDias,

      descripcion: "Evento recreativo para socios.",
    },
  });

  console.log("✅ Seed completado correctamente");
}

main()
  .catch((e) => {
    console.error("❌ Error en seed");

    console.error(e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
