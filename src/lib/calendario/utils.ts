import type {
  BloqueoCalendario,
  ReservaCalendario,
  TipoReserva,
} from "@/components/calendario/calendario.types";

/**
 * Convierte una fecha de reserva en:
 *
 * YYYY-MM-DD
 *
 * Las reservas representan un día, no una hora exacta.
 * Por eso evitamos depender de la zona horaria del navegador.
 */
export function getFechaKey(
  fecha: string | Date
): string {
  if (typeof fecha === "string") {
    return fecha.slice(0, 10);
  }

  const year = fecha.getFullYear();
  const month = String(
    fecha.getMonth() + 1
  ).padStart(2, "0");
  const day = String(
    fecha.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/**
 * Convierte YYYY-MM-DD en un objeto Date
 * utilizando la fecha local del navegador.
 *
 * Esto es útil para dibujar los mini-calendarios.
 */
export function fechaLocal(
  fecha: string
): Date {
  const [year, month, day] =
    fecha.split("-").map(Number);

  return new Date(
    year,
    month - 1,
    day
  );
}

/**
 * Formatea una fecha para mostrarla al usuario.
 */
export function formatFechaLarga(
  fecha: string | Date
): string {
  const fechaKey =
    getFechaKey(fecha);

  const date =
    fechaLocal(fechaKey);

  return new Intl.DateTimeFormat(
    "es-MX",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  ).format(date);
}

/**
 * Obtiene el nombre visual del lugar.
 */
export function formatLugar(
  lugar: string
): string {
  switch (lugar) {
    case "SALON_PRESIDENTE":
      return "Salón Presidente";

    case "SALON_PIÑATA":
      return "Salón Piñata";

    case "PALAPA":
      return "Palapa";

    default:
      return lugar;
  }
}

/**
 * Obtiene el nombre visual del tipo.
 */
export function formatTipoReserva(
  tipo: TipoReserva
): string {
  switch (tipo) {
    case "SALON":
      return "Salón";

    case "PALAPA":
      return "Palapa";

    default:
      return tipo;
  }
}

/**
 * Obtiene el nombre visual del horario.
 */
export function formatHorario(
  horario: string
): string {
  switch (horario) {
    case "OCHO_UNA":
      return "8:00 PM - 1:00 AM";

    case "NUEVE_DOS":
      return "9:00 PM - 2:00 AM";

    case "CUATRO_NUEVE":
      return "4:00 PM - 9:00 PM";

    case "CINCO_DIEZ":
      return "5:00 PM - 10:00 PM";

    default:
      return horario;
  }
}

/**
 * Determina si una fecha tiene al menos una reserva.
 */
export function tieneReservas(
  fecha: string,
  reservas: ReservaCalendario[]
): boolean {
  return reservas.some(
    (reserva) =>
      getFechaKey(reserva.fecha) ===
      fecha
  );
}

/**
 * Determina si una fecha tiene reservas de salón.
 */
export function tieneReservasSalon(
  fecha: string,
  reservas: ReservaCalendario[]
): boolean {
  return reservas.some(
    (reserva) =>
      getFechaKey(reserva.fecha) ===
        fecha &&
      reserva.tipo === "SALON"
  );
}

/**
 * Determina si una fecha tiene reservas de palapa.
 */
export function tieneReservasPalapa(
  fecha: string,
  reservas: ReservaCalendario[]
): boolean {
  return reservas.some(
    (reserva) =>
      getFechaKey(reserva.fecha) ===
        fecha &&
      reserva.tipo === "PALAPA"
  );
}

/**
 * Obtiene la cantidad de reservas de palapa
 * de una fecha.
 */
export function getOcupacionPalapa(
  fecha: string,
  reservas: ReservaCalendario[]
): number {
  return reservas.filter(
    (reserva) =>
      getFechaKey(reserva.fecha) ===
        fecha &&
      reserva.tipo === "PALAPA"
  ).length;
}

/**
 * Busca un bloqueo para una fecha y tipo.
 */
export function getBloqueo(
  fecha: string,
  tipo: TipoReserva,
  bloqueos: BloqueoCalendario[]
): BloqueoCalendario | null {
  return (
    bloqueos.find(
      (bloqueo) =>
        getFechaKey(bloqueo.fecha) ===
          fecha &&
        bloqueo.area === tipo &&
        bloqueo.activo !== false
    ) ?? null
  );
}

/**
 * Devuelve una clase visual para representar
 * la ocupación de palapas.
 */
export function getClaseOcupacionPalapa(
  ocupados: number,
  limite = 5
): string {
  if (ocupados >= limite) {
    return "ocupacion-completa";
  }

  if (ocupados >= limite - 1) {
    return "ocupacion-alta";
  }

  if (ocupados > 0) {
    return "ocupacion-media";
  }

  return "ocupacion-vacia";
}