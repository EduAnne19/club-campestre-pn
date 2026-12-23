
export type TipoReserva = "SALON" | "PALAPA";

export type LugarCalendario =
  | "SALON_PRESIDENTE"
  | "SALON_PIÑATA"
  | "PALAPA";

export type HorarioReserva =
  | "OCHO_UNA"
  | "NUEVE_DOS"
  | "CUATRO_NUEVE"
  | "CINCO_DIEZ";

export type ReservaCalendario = {
  id: string;
  fecha: string | Date;
  lugar: string;
  tipo: TipoReserva;
  horario: HorarioReserva | string;
  userId?: string;
  esPropia?: boolean;
  user?: {
    id?: string;
    name: string;
    accionNumber?: string;
  };
};

export type BloqueoCalendario = {
  id: string;
  fecha: string | Date;
  area: TipoReserva;
  motivo?: string | null;
  activo?: boolean;
};

export type EventoCalendario = {
  id: string;
  title: string;
  start: string;
  end?: string;
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  allDay?: boolean;
extendedProps?: {
  reserva?: ReservaCalendario;
  bloqueo?: BloqueoCalendario;
  tipo?: TipoReserva;
  ocupados?: number;
  limite?: number;
  reservas?: ReservaCalendario[];
  finalizada?: boolean;
};
};

export type DisponibilidadCalendario = {
  disponible: boolean;
  bloqueado: boolean;
  motivo?: string | null;
  ocupados: number;
  restantes: number;
  limite: number;
};

export type CalendarioProps = {
  reservas: ReservaCalendario[];
  bloqueos?: BloqueoCalendario[];
  esAdmin?: boolean;
};
