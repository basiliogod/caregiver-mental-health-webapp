import { ContextoHumor, NivelHumor } from "@/generated/prisma/enums";

export const NIVEIS_HUMOR = [
  NivelHumor.MUITO_BAIXO,
  NivelHumor.BAIXO,
  NivelHumor.NEUTRO,
  NivelHumor.BOM,
  NivelHumor.MUITO_BOM,
] as const;

export function pontuacaoHumor(nivel: NivelHumor): number {
  return NIVEIS_HUMOR.indexOf(nivel) + 1;
}

export const CONTEXTOS_HUMOR = [
  { id: ContextoHumor.CANSACO, label: "Cansaço" },
  { id: ContextoHumor.FALTA_SONO, label: "Falta de sono" },
  { id: ContextoHumor.ACUMULACAO_TAREFAS, label: "Acumulação de tarefas" },
  { id: ContextoHumor.PREOCUPACAO, label: "Preocupação" },
  { id: ContextoHumor.FALTA_APOIO, label: "Falta de apoio" },
  { id: ContextoHumor.FALTA_TEMPO, label: "Falta de tempo" },
  { id: ContextoHumor.SAUDE_PESSOA_CUIDADA, label: "Saúde da pessoa cuidada" },
  { id: ContextoHumor.SOBRECARGA, label: "Sobrecarga" },
  { id: ContextoHumor.SOLIDAO, label: "Solidão" },
  { id: ContextoHumor.OUTRO, label: "Outro" },
] as const;
