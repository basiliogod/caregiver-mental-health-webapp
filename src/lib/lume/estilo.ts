export type PeriodoDoDia = "madrugada" | "manha" | "tarde" | "noite";

export interface ContextoTemporal {
  periodo: PeriodoDoDia;
  diaDaSemana: string;
}

/** Período e dia da semana na hora de Lisboa, independentemente do fuso do servidor. */
export function contextoTemporal(agora: Date = new Date()): ContextoTemporal {
  const partes = new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Europe/Lisbon",
    hour: "numeric",
    hourCycle: "h23",
    weekday: "long",
  }).formatToParts(agora);
  const hora = Number(partes.find((p) => p.type === "hour")?.value ?? 12);
  const diaDaSemana = partes.find((p) => p.type === "weekday")?.value ?? "";

  const periodo: PeriodoDoDia =
    hora < 6 ? "madrugada" : hora < 12 ? "manha" : hora < 19 ? "tarde" : "noite";
  return { periodo, diaDaSemana };
}

/** Quem escreve pouco recebe pouco: ajusta a extensão da resposta à da mensagem. */
export function extensaoSugerida(mensagem: string): string {
  const n = mensagem.trim().length;
  if (n <= 60) return "1 a 2 frases";
  if (n <= 300) return "2 a 3 frases";
  return "até 2 parágrafos curtos";
}
