import { describe, expect, it, vi } from "vitest";
import { evolutionRange, navigation, parseCreate, parseFilters, parsePreferences, presentEntry, resolveSelection, statistics } from "./domain";
import { periodRange } from "@/features/bem-estar/selectors";
import type { RegistoHumor } from "@/generated/prisma/client";
const valid = {
  nivel: "BOM",
  nivelStress: 2,
  tagsContexto: ["CANSACO"]
};
function entry(id: string, date: string, nivel: RegistoHumor["nivel"], nivelStress: number) {
  return presentEntry({
    id,
    cuidadorId: "a",
    dataHora: new Date(date),
    nivel,
    nivelStress,
    tagsContexto: ["CANSACO"],
    notasOpcionais: null,
    outroContextoPositivo: null,
    outroContextoNegativo: null,
  });
}
describe("contratos de bem-estar", () => {
  it.each([true, false, [2], "2", null, 0, 6, 1.5, {}, undefined])("rejeita stress indevido %j", nivelStress => {
    expect(() => parseCreate({
      ...valid,
      nivelStress
    })).toThrow();
  });
  it.each([null, [], "text", true])("rejeita corpo %j", body => {
    expect(() => parseCreate(body)).toThrow();
  });
  it.each([null, true, 0, "2026-02-30T12:00:00Z", "2026-11-17", "2026-11-17T12:00:00", "2026-11-17T25:00:00Z"])("rejeita data indevida %j", dataHora => {
    expect(() => parseCreate({
      ...valid,
      dataHora
    })).toThrow();
  });
  it("valida enums e contextos e normaliza notas", () => {
    expect(() => parseCreate({
      ...valid,
      nivel: 4
    })).toThrow();
    expect(() => parseCreate({
      ...valid,
      tagsContexto: ["CANSACO", "CANSACO"]
    })).toThrow();
    expect(() => parseCreate({
      ...valid,
      tagsContexto: ["UNKNOWN"]
    })).toThrow();
    expect(() => parseCreate({
      ...valid,
      tagsContexto: null
    })).toThrow();
    expect(parseCreate({
      ...valid,
      notasOpcionais: "  ",
      dataHora: "2026-11-17T12:00:00+01:00"
    })).toMatchObject({
      notasOpcionais: null,
      dataHora: new Date("2026-11-17T11:00:00Z")
    });
    expect(parseCreate({
      nivel: "BOM",
      nivelStress: 2
    }).tagsContexto).toEqual([]);
  });
  it("normaliza contexto legado e rejeita filtros contraditórios", () => {
    expect(parseFilters(new URLSearchParams("context=fatigue&mood=4"))).toMatchObject({
      context: "CANSACO",
      mood: 4
    });
    for (const p of ["from=2026-02-30&to=2026-03-01", "from=2026-11-30&to=2026-11-01", "nivel=true", "periodo=bad&order=no", "lowMood=1"]) expect(() => parseFilters(new URLSearchParams(p))).toThrow();
  });
  it("valida preferências e períodos", () => {
    expect(parsePreferences(["week", "month", "quarter"])).toEqual(["week", "month", "quarter"]);
    for (const p of [["week", "week", "month"], ["week"], ["week", "month", "unknown"]]) expect(() => parsePreferences(p)).toThrow();
    expect(() => resolveSelection(new URLSearchParams("period=bad"))).toThrow();
    expect(() => evolutionRange(new URLSearchParams("periodo=custom&from=2026-11-01"))).toThrow();
  });
  it("mantém janelas móveis na API e calendário com anchor", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-17T12:00:00Z"));
    try {
      expect(evolutionRange(new URLSearchParams("periodo=month")).range).toEqual({
        from: "2026-10-19",
        to: "2026-11-17"
      });
      expect(evolutionRange(new URLSearchParams("periodo=month&anchor=2026-11-17")).range).toEqual({
        from: "2026-11-01",
        to: "2026-11-30"
      });
    } finally {
      vi.useRealTimers();
    }
  });
  it("preserva personalizado nas ligações e limpa ao mudar período", () => {
    const nav = navigation({
      period: "month",
      anchor: "2026-11-01"
    }, new URLSearchParams("from=2026-11-03&to=2026-11-06"));
    expect(nav.query).toContain("from=2026-11-03");
    expect(nav.next).not.toContain("from=");
  });
});
describe("estatísticas no servidor", () => {
  const selection = {
    period: "month",
    anchor: "2026-11-01"
  } as const;
  it("mantém metadados e lacunas sem zeros", () => {
    const s = statistics([], selection);
    expect(s.totalRegistos).toBe(0);
    expect(s.humorMedio).toBeNull();
    expect(s.serieGrafico).toEqual([]);
    expect(s.pontosGrafico.every(p => p.mood === null && p.count === 0)).toBe(true);
    expect(s.padroesPorDiaSemana).toHaveLength(7);
  });
  it("pondera registos, agrupa por Lisboa e inclui notas nos pontos", () => {
    const rows = [entry("a", "2026-11-02T10:00:00Z", "MUITO_BAIXO", 5), entry("b", "2026-11-02T11:00:00Z", "BOM", 1), entry("c", "2026-11-09T12:00:00Z", "MUITO_BOM", 5)];
    const s = statistics(rows, selection);
    expect(s.humorMedio).toBe(10 / 3);
    expect(s.serieGrafico[0].humor).toBe(2.5);
    expect(s.padroesPorDiaSemana[0].mood).toBe(10 / 3);
    expect(s.padroesPorDiaSemana[1].mood).toBeNull();
    expect(s.pontosGrafico.flatMap(p => p.entries)).toHaveLength(3);
    expect(s.destaques.find(h => h.field === "stress")).toMatchObject({
      day: "2026-11-09",
      dayCount: 2
    });
    expect(s.diasStressElevado).toBe(2);
  });
  it("usa o dia civil correto no horário de verão", () => {
    const row = entry("a", "2026-06-01T23:30:00Z", "BOM", 2);
    expect(row.day).toBe("2026-06-02");
    const s = statistics([row], {
      period: "week",
      anchor: "2026-06-02"
    });
    expect(s.serieGrafico[0].data).toBe("2026-06-02");
  });
  it("agrupa mês e trimestre por semana e semestre por mês", () => {
    expect(statistics([], selection).pontosGrafico).toHaveLength(6);
    expect(statistics([], {
      period: "half-year",
      anchor: "2026-11-17"
    }).pontosGrafico).toHaveLength(6);
    expect(periodRange({
      period: "week",
      anchor: "2026-11-17"
    })).toEqual({
      from: "2026-11-16",
      to: "2026-11-22"
    });
  });
});
