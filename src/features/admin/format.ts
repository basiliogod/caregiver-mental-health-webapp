import type { EstadoAcompanhamento, NivelRisco, PontoEvolucao } from "./types";

const DAY = 24 * 60 * 60 * 1000;

/** "hoje", "há 1 dia", "há 9 dias" — distância em dias de calendário. */
export function diasDesde(iso: string | null, now = new Date()): string {
  if (!iso) return "sem registos";
  const then = new Date(iso);
  const start = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.max(0, Math.round((start(now) - start(then)) / DAY));
  if (days === 0) return "hoje";
  return days === 1 ? "há 1 dia" : `há ${days} dias`;
}

export function estadoLabel(estado: EstadoAcompanhamento): string {
  switch (estado) {
    case "PENDENTE":
      return "Por contactar";
    case "EM_ACOMPANHAMENTO":
      return "Em acompanhamento";
    case "RESOLVIDO":
      return "Resolvido";
    default:
      return "Contactado";
  }
}

export function riscoLabel(nivel: NivelRisco): string {
  return nivel === "RISCO_ALTO" ? "Risco alto" : "Risco médio";
}

export function pluralCuidadores(total: number): string {
  return total === 1 ? "1 cuidador" : `${total} cuidadores`;
}

export interface DiaEvolucao {
  data: string;
  humor: number | null;
}

/**
 * Preenche a janela de 14 dias terminada em `now` com um ponto por dia.
 * As chaves seguem o formato da API (data UTC, AAAA-MM-DD).
 */
export function janela14Dias(
  pontos: readonly PontoEvolucao[],
  now = new Date(),
): DiaEvolucao[] {
  const porDia = new Map(pontos.map((p) => [p.data, p.humor]));
  const hoje = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  return Array.from({ length: 14 }, (_, index) => {
    const data = new Date(hoje - (13 - index) * DAY).toISOString().slice(0, 10);
    return { data, humor: porDia.get(data) ?? null };
  });
}

export function formatDia(data: string): string {
  return new Date(`${data}T00:00:00Z`).toLocaleDateString("pt-PT", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
