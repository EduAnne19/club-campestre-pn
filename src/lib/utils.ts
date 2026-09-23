export function formatHorario(horario: string) {
  switch (horario) {
    case "OCHO_UNA":
      return "8pm - 1am";

    case "NUEVE_DOS":
      return "9pm - 2am";

    case "CUATRO_NUEVE":
      return "4pm - 9pm";

    case "CINCO_DIEZ":
      return "5pm - 10pm";

    default:
      return horario;
  }
}