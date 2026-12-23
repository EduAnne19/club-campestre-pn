-- AlterTable
ALTER TABLE "AlbumGaleria" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "modifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "visibleSocios" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "AlbumGaleria_deletedAt_idx" ON "AlbumGaleria"("deletedAt");

-- CreateIndex
CREATE INDEX "AlbumGaleria_visibleSocios_idx" ON "AlbumGaleria"("visibleSocios");
