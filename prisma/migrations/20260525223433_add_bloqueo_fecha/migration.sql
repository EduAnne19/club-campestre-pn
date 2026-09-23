-- CreateEnum
CREATE TYPE "AreaBloqueo" AS ENUM ('SALON', 'PALAPA');

-- CreateTable
CREATE TABLE "BloqueoFecha" (
    "id" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "area" "AreaBloqueo" NOT NULL,
    "motivo" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BloqueoFecha_pkey" PRIMARY KEY ("id")
);
