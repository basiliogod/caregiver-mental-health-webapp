import { MOODS, STRESS } from "@/lib/bem-estar/catalog";
import { NIVEIS_HUMOR } from "@/lib/humor";
import { diaLisboa } from "@/lib/datas";

/** Itens do M0_Histórico de dados (conversas e registos de ânimo). */
export interface ItemHistorico {
  id: string;
  quando: string;
  titulo: string;
}

const DIA = 24 * 60 * 60 * 1000;

const hora = (data: Date) =>
  new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Europe/Lisbon",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);

/** "Hoje · 21:40", "Ontem · 08:15", "28 out · 22:05" (hora de Lisboa). */
export function rotuloData(data: Date, agora = new Date()): string {
  const dia = diaLisboa(data);
  if (dia === diaLisboa(agora)) return `Hoje · ${hora(data)}`;
  if (dia === diaLisboa(new Date(agora.getTime() - DIA)))
    return `Ontem · ${hora(data)}`;
  // Abreviaturas explícitas: o ICU formata "pt-PT" curto como "28/10".
  const [ano, mes, diaMes] = dia.split("-");
  const mesmoAno = ano === diaLisboa(agora).slice(0, 4);
  const base = `${Number(diaMes)} ${MESES[Number(mes) - 1]}`;
  return `${mesmoAno ? base : `${base} ${ano}`} · ${hora(data)}`;
}

const MESES = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
] as const;

const MAX_TITULO = 40;

/** Título da conversa a partir da primeira mensagem escrita pelo cuidador. */
export function tituloConversa(primeiraMensagem: string | null | undefined): string {
  const texto = primeiraMensagem?.trim().replace(/\s+/g, " ");
  if (!texto) return "Conversa sem mensagens";
  const curto =
    texto.length > MAX_TITULO
      ? `${texto.slice(0, MAX_TITULO).trimEnd()}…`
      : texto;
  return `«${curto}»`;
}

/** "Humor: Bem · Stress: Moderado". */
export function tituloRegisto(r: { nivel: string; nivelStress: number }): string {
  const indice = (NIVEIS_HUMOR as readonly string[]).indexOf(r.nivel);
  const humor = MOODS[indice]?.label ?? r.nivel;
  const stress = STRESS.find((s) => s.value === r.nivelStress)?.label;
  return stress ? `Humor: ${humor} · Stress: ${stress}` : `Humor: ${humor}`;
}
