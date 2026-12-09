-- CreateEnum
CREATE TYPE "TipoArchivoGaleria" AS ENUM ('IMAGEN', 'VIDEO', 'DOCUMENTO', 'AUDIO');

-- CreateEnum
CREATE TYPE "EstadoArchivoGaleria" AS ENUM ('PUBLICADO', 'OCULTO');

-- CreateTable
CREATE TABLE "AlbumGaleria" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "portadaPath" TEXT,
    "creadoPorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AlbumGaleria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArchivoGaleria" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "nombreOriginal" TEXT NOT NULL,
    "descripcion" TEXT,
    "tipo" "TipoArchivoGaleria" NOT NULL,
    "mimeType" TEXT NOT NULL,
    "extension" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "fechaContenido" TIMESTAMP(3),
    "albumId" TEXT,
    "subidoPorId" TEXT NOT NULL,
    "estado" "EstadoArchivoGaleria" NOT NULL DEFAULT 'PUBLICADO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArchivoGaleria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AlbumGaleria_createdAt_idx" ON "AlbumGaleria"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ArchivoGaleria_storagePath_key" ON "ArchivoGaleria"("storagePath");

-- CreateIndex
CREATE INDEX "ArchivoGaleria_tipo_idx" ON "ArchivoGaleria"("tipo");

-- CreateIndex
CREATE INDEX "ArchivoGaleria_estado_idx" ON "ArchivoGaleria"("estado");

-- CreateIndex
CREATE INDEX "ArchivoGaleria_createdAt_idx" ON "ArchivoGaleria"("createdAt");

-- CreateIndex
CREATE INDEX "ArchivoGaleria_fechaContenido_idx" ON "ArchivoGaleria"("fechaContenido");

-- CreateIndex
CREATE INDEX "ArchivoGaleria_albumId_idx" ON "ArchivoGaleria"("albumId");

-- AddForeignKey
ALTER TABLE "AlbumGaleria" ADD CONSTRAINT "AlbumGaleria_creadoPorId_fkey" FOREIGN KEY ("creadoPorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArchivoGaleria" ADD CONSTRAINT "ArchivoGaleria_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "AlbumGaleria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArchivoGaleria" ADD CONSTRAINT "ArchivoGaleria_subidoPorId_fkey" FOREIGN KEY ("subidoPorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
