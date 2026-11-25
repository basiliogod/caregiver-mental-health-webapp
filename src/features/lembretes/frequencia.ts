import { MAX_HORARIOS, MAX_NOME, type LembreteInput } from "@/lib/lembretes";

export { MAX_HORARIOS, MAX_NOME };

/** Lembrete tal como chega da API (`ConfiguracaoLembrete`). */
export interface Lembrete extends LembreteInput {
  id: string;
}

/** Nome de um lembrete ao qual o cuidador não deu outro: a pausa de 2 minutos. */
export const DESCRICAO_PREDEFINIDA = "Pausa de 2 minutos";

/** Horário de um lembrete novo e de cada horário acrescentado. */
export const HORARIO_PREDEFINIDO = "09:00";

export type Frequencia = "diaria" | "dias-uteis" | "personalizada";

/** Dias da semana como em `Date.getDay()`: 0 é domingo. */
export const TODOS_OS_DIAS = [0, 1, 2, 3, 4, 5, 6] as const;
export const DIAS_UTEIS = [1, 2, 3, 4, 5] as const;

export const FREQUENCIAS: readonly { value: Frequencia; label: string }[] = [
  { value: "diaria", label: "Diária" },
  { value: "dias-uteis", label: "Dias úteis" },
  { value: "personalizada", label: "Personalizada" },
];

/** Dias pela ordem de uma semana portuguesa (segunda a domingo). */
export const DIAS_SEMANA: readonly {
  dia: number;
  curto: string;
  nome: string;
}[] = [
  { dia: 1, curto: "Seg", nome: "Segunda-feira" },
  { dia: 2, curto: "Ter", nome: "Terça-feira" },
  { dia: 3, curto: "Qua", nome: "Quarta-feira" },
  { dia: 4, curto: "Qui", nome: "Quinta-feira" },
  { dia: 5, curto: "Sex", nome: "Sexta-feira" },
  { dia: 6, curto: "Sáb", nome: "Sábado" },
  { dia: 0, curto: "Dom", nome: "Domingo" },
];

function mesmosDias(a: readonly number[], b: readonly number[]) {
  const set = new Set(a);
  return set.size === b.length && b.every((dia) => set.has(dia));
}

/** Frequência que corresponde a um conjunto de dias guardado. */
export function frequenciaDe(dias: readonly number[]): Frequencia {
  if (mesmosDias(dias, TODOS_OS_DIAS)) return "diaria";
  if (mesmosDias(dias, DIAS_UTEIS)) return "dias-uteis";
  return "personalizada";
}

/** Dias a guardar para uma frequência; a personalizada usa os dias escolhidos. */
export function diasDe(frequencia: Frequencia, escolhidos: readonly number[]) {
  if (frequencia === "diaria") return [...TODOS_OS_DIAS];
  if (frequencia === "dias-uteis") return [...DIAS_UTEIS];
  return ordenarDias(escolhidos);
}

/** Ordena os dias de segunda a domingo. */
export function ordenarDias(dias: readonly number[]) {
  const ordem = (dia: number) => (dia === 0 ? 7 : dia);
  return [...new Set(dias)].sort((a, b) => ordem(a) - ordem(b));
}

/** Junta itens como em português: "a", "a e b", "a, b e c". */
export function juntar(itens: readonly string[]) {
  if (itens.length <= 1) return itens.join("");
  return `${itens.slice(0, -1).join(", ")} e ${itens.at(-1)}`;
}

/**
 * Ex.: "Diária · 10:30 e 16:00" ou "Seg, Qua e Sex · 09:00 · Em pausa". Um
 * lembrete personalizado ainda sem dias (a meio da edição) diz-no.
 */
export function resumoLembrete({
  frequenciaDias,
  horarios,
  ativo = true,
}: Pick<LembreteInput, "frequenciaDias" | "horarios"> & { ativo?: boolean }) {
  const frequencia = frequenciaDe(frequenciaDias);
  const dias = !frequenciaDias.length
    ? "Sem dias escolhidos"
    : frequencia === "personalizada"
      ? juntar(
          ordenarDias(frequenciaDias).map(
            (dia) => DIAS_SEMANA.find((d) => d.dia === dia)?.curto ?? "",
          ),
        )
      : FREQUENCIAS.find((f) => f.value === frequencia)!.label;
  const pausa = ativo ? "" : " · Em pausa";
  return `${dias} · ${juntar([...horarios].sort())}${pausa}`;
}

/**
 * Chave do formulário de edição: muda quando o lembrete guardado muda (por
 * exemplo, pausado na lista), para o formulário preservado entre navegações
 * não mostrar dados antigos; um rascunho sobre os mesmos dados mantém-se.
 */
export function chaveLembrete(lembrete: Lembrete) {
  return JSON.stringify([
    lembrete.id,
    lembrete.descricao,
    lembrete.ativo,
    lembrete.frequenciaDias,
    lembrete.horarios,
  ]);
}

/** Horários de 30 em 30 minutos, mais os já guardados que fujam a essa grelha. */
export function opcoesHorario(extra: readonly string[] = []) {
  const base = Array.from({ length: 48 }, (_, i) => {
    const horas = String(Math.floor(i / 2)).padStart(2, "0");
    return `${horas}:${i % 2 ? "30" : "00"}`;
  });
  return [...new Set([...base, ...extra])].sort();
}

/** Horário de uma linha nova: 09:00 ou, se já existir, a hora livre seguinte. */
export function novoHorario(existentes: readonly string[]) {
  const opcoes = opcoesHorario();
  const inicio = opcoes.indexOf(HORARIO_PREDEFINIDO);
  const horasCertas = Array.from(
    { length: 24 },
    (_, h) => opcoes[(inicio + h * 2) % opcoes.length],
  );
  return (
    horasCertas.find((hora) => !existentes.includes(hora)) ??
    HORARIO_PREDEFINIDO
  );
}
