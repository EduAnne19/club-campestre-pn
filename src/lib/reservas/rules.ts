type TipoReserva = "SALON" | "PALAPA";

type RuleConfig = {
  tipo: TipoReserva;
  horarios: string[];
  diasPermitidos: number[];
  maxPorHorario?: number;
};

export const RULES: Record<
  string,
  RuleConfig
> = {

  /* -----------------------------------
     SALÓN PRESIDENTE
     Lunes a sábado
  ----------------------------------- */

  SALON_PRESIDENTE: {
    tipo: "SALON",

    horarios: [
      "OCHO_UNA",
      "NUEVE_DOS",
    ],

    diasPermitidos: [
      1, // lunes
      2,
      3,
      4,
      5,
      6, // sábado
    ],
  },

  /* -----------------------------------
     SALÓN PIÑATA
     Lunes a Sábado
  ----------------------------------- */

  SALON_PIÑATA: {
    tipo: "SALON",

    horarios: [
      "OCHO_UNA",
      "NUEVE_DOS",
    ],

    diasPermitidos: [
      1, // lunes
      2,
      3,
      4,
      5,
      6, // sábado
    ],
  },

  /* -----------------------------------
     PALAPA
     Martes, Miércoles y Jueves
  ----------------------------------- */

  PALAPA: {
    tipo: "PALAPA",

    horarios: [
      "CUATRO_NUEVE",
      "CINCO_DIEZ",
    ],

    diasPermitidos: [
      2,  //martes
      3,  //miercoles
      4,  //jueves
    ],
    maxPorHorario: 5,
  },
};