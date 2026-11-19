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

const CONTEXT_LABELS: Record<ContextoHumor, string> = {
  CANSACO: "Cansaço",
  FALTA_SONO: "Falta de sono",
  ACUMULACAO_TAREFAS: "Acumulação de tarefas",
  PREOCUPACAO: "Preocupação",
  FALTA_APOIO: "Falta de apoio",
  FALTA_TEMPO: "Falta de tempo",
  SAUDE_PESSOA_CUIDADA: "Saúde da pessoa cuidada",
  SOBRECARGA: "Sobrecarga",
  SOLIDAO: "Solidão",
  OUTRO: "Outro",
  DESCANSO: "Descanso",
  DORMIR_BEM: "Dormir bem",
  APOIO_OUTRAS_PESSOAS: "Apoio de outras pessoas",
  TEMPO_PARA_MIM: "Tempo para mim",
  MOMENTOS_AGRADAVEIS: "Momentos agradáveis",
  TAREFAS_ORGANIZADAS: "Tarefas organizadas",
  COMPANHIA: "Companhia",
  ATIVIDADE_FISICA: "Atividade física",
  MELHORIA_PESSOA_CUIDADA: "Melhoria da pessoa cuidada",
  OUTRO_POSITIVO: "Outro (positivo)",
};
export const CONTEXTOS_HUMOR = Object.values(ContextoHumor).map(id => ({ id, label: CONTEXT_LABELS[id] }));
