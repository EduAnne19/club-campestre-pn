/*
  Warnings:

  - You are about to drop the column `cancha` on the `Reserva` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[accionNumber]` on the table `User` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `horario` to the `Reserva` table without a default value. This is not possible if the table is not empty.
  - Added the required column `lugar` to the `Reserva` table without a default value. This is not possible if the table is not empty.
  - Added the required column `tipo` to the `Reserva` table without a default value. This is not possible if the table is not empty.
  - Added the required column `accionNumber` to the `User` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `User` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TipoReserva" AS ENUM ('SALON', 'PALAPA');

-- CreateEnum
CREATE TYPE "HorarioReserva" AS ENUM ('OCHO_UNA', 'NUEVE_DOS', 'CINCO_DIEZ');

-- AlterTable
ALTER TABLE "Reserva" DROP COLUMN "cancha",
ADD COLUMN     "horario" "HorarioReserva" NOT NULL,
ADD COLUMN     "lugar" TEXT NOT NULL,
ADD COLUMN     "tipo" "TipoReserva" NOT NULL;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "accionNumber" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "email" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "User_accionNumber_key" ON "User"("accionNumber");
