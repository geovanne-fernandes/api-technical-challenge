import { addMinutes, differenceInMinutes, isValid, parseISO } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

export const TIMEZONE = "America/Sao_Paulo";
export const ABERTURA_MINUTOS = 8 * 60;
export const FECHAMENTO_MINUTOS = 19 * 60;
export const DESLOCAMENTO_MINUTOS = 30;

const ISO_COM_OFFSET =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;
const DATA_LOCAL = /^\d{4}-\d{2}-\d{2}$/;

export function isoComOffsetValido(valor: string): boolean {
  if (!ISO_COM_OFFSET.test(valor)) return false;
  return isValid(parseISO(valor));
}

export function dataLocalValida(valor: string): boolean {
  if (!DATA_LOCAL.test(valor)) return false;

  try {
    const data = fromZonedTime(`${valor}T12:00:00`, TIMEZONE);
    return (
      isValid(data) &&
      formatInTimeZone(data, TIMEZONE, "yyyy-MM-dd") === valor
    );
  } catch {
    return false;
  }
}

export function paraData(valor: string): Date {
  return parseISO(valor);
}

export function paraIsoLocal(data: Date): string {
  return formatInTimeZone(data, TIMEZONE, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

export function adicionarMinutos(data: Date, minutos: number): Date {
  return addMinutes(data, minutos);
}

export function dataLocal(data: Date): string {
  return formatInTimeZone(data, TIMEZONE, "yyyy-MM-dd");
}

export function minutosDoDia(data: Date): number {
  const horas = Number(formatInTimeZone(data, TIMEZONE, "HH"));
  const minutos = Number(formatInTimeZone(data, TIMEZONE, "mm"));
  return horas * 60 + minutos;
}

export function estaNaJanelaDeAtendimento(
  inicio: Date,
  fim: Date,
): boolean {
  return (
    dataLocal(inicio) === dataLocal(fim) &&
    minutosDoDia(inicio) >= ABERTURA_MINUTOS &&
    minutosDoDia(fim) <= FECHAMENTO_MINUTOS
  );
}

export function criarDataLocal(data: string, minutos: number): Date {
  const horas = Math.floor(minutos / 60)
    .toString()
    .padStart(2, "0");
  const mins = (minutos % 60).toString().padStart(2, "0");
  return fromZonedTime(`${data}T${horas}:${mins}:00`, TIMEZONE);
}

export function diferencaEmMinutos(dataA: Date, dataB: Date): number {
  return differenceInMinutes(dataA, dataB);
}

export function mesmoTurno(dataA: Date, dataB: Date): boolean {
  return (minutosDoDia(dataA) < 12 * 60) === (minutosDoDia(dataB) < 12 * 60);
}
