export type TipoReserva = "SALON" | "PALAPA";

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
  motivo?: string;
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
  };
};

export type DisponibilidadCalendario = {
  disponible: boolean;
  bloqueado: boolean;
  motivo?: string;
  ocupados: number;
  restantes: number;
  limite: number;
};

export type CalendarioProps = {
  reservas: ReservaCalendario[];
  bloqueos?: BloqueoCalendario[];
  esAdmin?: boolean;
};