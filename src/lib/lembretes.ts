/** Número máximo de horários num lembrete. */
export const MAX_HORARIOS = 4;

/** Número máximo de caracteres do nome de um lembrete. */
export const MAX_NOME = 60;

export interface LembreteInput {
  descricao: string;
  ativo: boolean;
  frequenciaDias: number[];
  horarios: string[];
}

export function validarLembrete(value: unknown): value is LembreteInput {
  if (!value || typeof value !== "object") return false;
  const data = value as LembreteInput;
  return (
    typeof data.descricao === "string" &&
    data.descricao.trim().length > 0 &&
    data.descricao.trim().length <= MAX_NOME &&
    typeof data.ativo === "boolean" &&
    Array.isArray(data.frequenciaDias) &&
    data.frequenciaDias.length > 0 &&
    new Set(data.frequenciaDias).size === data.frequenciaDias.length &&
    data.frequenciaDias.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
    Array.isArray(data.horarios) &&
    data.horarios.length > 0 &&
    data.horarios.length <= MAX_HORARIOS &&
    data.horarios.every(
      (h) => typeof h === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(h),
    ) &&
    new Set(data.horarios).size === data.horarios.length
  );
}
