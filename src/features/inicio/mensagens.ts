import { LIMITS } from "@/lib/bem-estar/catalog";
import { diaLisboa } from "@/lib/datas";

/** Campos do último registo emocional que o ecrã de início considera. */
export interface UltimoRegisto {
  dataHora: Date;
  nivel: "MUITO_BAIXO" | "BAIXO" | "NEUTRO" | "BOM" | "MUITO_BOM";
  nivelStress: number;
  tagsContexto: readonly string[];
}

export interface MensagensInicio {
  saudacao: string;
  registo: string;
  pausa: string;
}

const DIA = 24 * 60 * 60 * 1000;
/** Um registo só sugere a pausa enquanto ainda descreve como a pessoa está. */
const JANELA_RECENTE = 3 * DIA;
const SINAIS_CANSACO = new Set(["CANSACO", "FALTA_SONO", "SOBRECARGA"]);
const HUMOR_BAIXO = new Set(["MUITO_BAIXO", "BAIXO"]);
const CONVITE_PAUSA = "Respiramos juntos durante 2 minutos?";

/** Mensagens do Lume no M1_Início, ajustadas ao nome e ao último registo. */
export function mensagensInicio({
  nome,
  ultimoRegisto,
  agora = new Date(),
}: {
  nome: string | null;
  ultimoRegisto: UltimoRegisto | null;
  agora?: Date;
}): MensagensInicio {
  const quem = nome?.trim();
  const saudacao = `Olá${quem ? `, ${quem}` : ""}! Eu sou o Lume. Como te sentes hoje? Podes escrever-me aqui.`;

  const registouHoje =
    ultimoRegisto !== null &&
    diaLisboa(ultimoRegisto.dataHora) === diaLisboa(agora);
  const registo = registouHoje
    ? "Já registaste como te sentes hoje. Se algo mudou, podes fazer um novo registo."
    : "Que tal registarmos como te sentes? Demora menos de 15 segundos.";

  return { saudacao, registo, pausa: `${motivoPausa(ultimoRegisto, agora)} ${CONVITE_PAUSA}` };
}

function motivoPausa(registo: UltimoRegisto | null, agora: Date): string {
  const recente =
    registo !== null &&
    agora.getTime() - registo.dataHora.getTime() <= JANELA_RECENTE;
  if (!recente) return "Que tal uma pequena pausa?";
  if (registo.tagsContexto.some((tag) => SINAIS_CANSACO.has(tag)))
    return "Reparei que andas cansado/a.";
  if (registo.nivelStress >= LIMITS.highStress)
    return "Reparei que o stress tem estado elevado.";
  if (HUMOR_BAIXO.has(registo.nivel))
    return "Reparei que não tens estado bem.";
  return "Que tal uma pequena pausa?";
}
