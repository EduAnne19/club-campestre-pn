
export const MAX_FILE_SIZE = 100 * 1024 * 1024;

export const FORMATOS_GALERIA = {
  IMAGEN: ["jpg", "jpeg", "png", "webp", "gif"],
  VIDEO: ["mp4", "webm", "mov"],
  DOCUMENTO: ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx"],
  AUDIO: ["mp3", "wav", "ogg", "m4a"],
} as const;

export type TipoArchivoGaleria =
  keyof typeof FORMATOS_GALERIA;

export function obtenerExtension(nombre: string): string {
  return nombre.split(".").pop()?.toLowerCase() ?? "";
}

export function obtenerTipoArchivo(
  nombre: string
): TipoArchivoGaleria | null {
  const extension = obtenerExtension(nombre);

  for (const [tipo, extensiones] of Object.entries(FORMATOS_GALERIA)) {
    if ((extensiones as readonly string[]).includes(extension)) {
      return tipo as TipoArchivoGaleria;
    }
  }

  return null;
}

export function validarArchivo(archivo: File): string | null {
  if (archivo.size === 0) {
    return "El archivo está vacío.";
  }

  if (archivo.size > MAX_FILE_SIZE) {
    return "El archivo supera el límite de 100 MB.";
  }

  if (!obtenerTipoArchivo(archivo.name)) {
    return "El formato del archivo no está permitido.";
  }

  return null;
}
