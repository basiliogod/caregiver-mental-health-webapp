import { describe, expect, it } from "vitest";
import {
  addDays,
  average,
  contextCounts,
  dayKey,
  filterEntries,
  periodRange,
  shiftPeriod,
  isDateKey,
  highlights,
} from "./selectors";
import { makeFixtures } from "@/lib/data/bem-estar/fixtures";
import { statistics, presentEntry } from "@/lib/bem-estar/domain";
import { NIVEIS_HUMOR } from "@/lib/humor";
import type { PeriodSelection } from "./types";
import type { MoodEntry } from "./types";
function chartPoints(rows: MoodEntry[], selection: PeriodSelection) {
  const views = rows.map(e => presentEntry({ id:e.id, cuidadorId:"test", dataHora:new Date(e.recordedAt), nivel:NIVEIS_HUMOR[e.mood-1], nivelStress:e.stress, tagsContexto:e.contextIds, notasOpcionais:e.note, outroContextoPositivo:null, outroContextoNegativo:null }));
  return statistics(views, selection).pontosGrafico;
}
const entries = makeFixtures();
describe("destaques limitados e filtros exatos", () => {
  it("mantém dois cartões, escolhe o dia mais recente num empate e conta os dias únicos", () => {
    const sample: MoodEntry[] = [
      {
        ...entries[0],
        id: "a",
        recordedAt: "2026-10-26T10:00:00Z",
        mood: 5,
        stress: 4,
      },
      {
        ...entries[0],
        id: "b",
        recordedAt: "2026-10-28T10:00:00Z",
        mood: 5,
        stress: 2,
      },
      {
        ...entries[0],
        id: "c",
        recordedAt: "2026-10-28T12:00:00Z",
        mood: 5,
        stress: 5,
      },
    ];
    expect(highlights(sample)).toEqual([
      {
        field: "mood",
        title: "Humor mais positivo",
        score: 5,
        day: "2026-10-28",
        dayCount: 2,
      },
      {
        field: "stress",
        title: "Maior stress",
        score: 5,
        day: "2026-10-28",
        dayCount: 1,
      },
    ]);
    expect(filterEntries(sample, { mood: 5 })).toHaveLength(3);
    expect(filterEntries(sample, { stress: 5 })).toHaveLength(1);
    expect(highlights([])).toEqual([]);
  });
  it("não aumenta o número de cartões nos seis meses", () => {
    expect(highlights(entries)).toHaveLength(2);
    expect(
      highlights(entries).every((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.day)),
    ).toBe(true);
  });
});
describe("calendário e períodos de Lisboa", () => {
  it("rejeita datas impossíveis em parâmetros de URL", () => {
    expect(isDateKey("2026-02-30")).toBe(false);
    expect(isDateKey("2026-99-01")).toBe(false);
    expect(isDateKey("2028-02-29")).toBe(true);
  });
  it("converte os instantes de verão e inverno para o dia local", () => {
    expect(dayKey("2026-07-01T23:30:00Z")).toBe("2026-07-02");
    expect(dayKey("2026-11-01T23:30:00Z")).toBe("2026-11-01");
  });
  it("começa na segunda e atravessa meses e anos", () => {
    expect(periodRange({ period: "week", anchor: "2026-11-01" })).toEqual({
      from: "2026-10-26",
      to: "2026-11-01",
    });
    expect(periodRange({ period: "fortnight", anchor: "2027-01-04" })).toEqual({
      from: "2026-12-28",
      to: "2027-01-10",
    });
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
  it("desloca intervalos mensais sem saltos causados pelo dia 31", () => {
    expect(
      shiftPeriod({ period: "month", anchor: "2026-10-31" }, -1).anchor,
    ).toBe("2026-09-01");
    expect(periodRange({ period: "quarter", anchor: "2026-10-26" })).toEqual({
      from: "2026-08-01",
      to: "2026-10-31",
    });
    expect(periodRange({ period: "half-year", anchor: "2026-10-26" })).toEqual({
      from: "2026-05-01",
      to: "2026-10-31",
    });
  });
});
describe("agregação e filtros", () => {
  const week = filterEntries(entries, {
    range: { from: "2026-10-26", to: "2026-11-01" },
  });
  it("reproduz os cinco registos detalhados e médias do Figma", () => {
    expect(week).toHaveLength(5);
    expect(average(week, "mood")).toBe(3.2);
    expect(average(week, "stress")).toBe(3);
  });
  it("representa lacunas por null e nunca por zero", () => {
    const points = chartPoints(entries, {
      period: "week",
      anchor: "2026-10-26",
    });
    expect(points).toHaveLength(7);
    expect(points[5].mood).toBeNull();
    expect(points[6].count).toBe(0);
    expect(average([], "mood")).toBeNull();
  });
  it("pondera por registo e não pela média dos dias", () => {
    const day: MoodEntry[] = [
      { ...week[0], id: "a", recordedAt: "2026-10-26T10:00:00Z", mood: 1 },
      { ...week[0], id: "b", recordedAt: "2026-10-26T12:00:00Z", mood: 5 },
      { ...week[0], id: "c", recordedAt: "2026-10-27T10:00:00Z", mood: 5 },
    ];
    expect(average(day, "mood")).toBeCloseTo(11 / 3);
    expect(
      chartPoints(day, { period: "week", anchor: "2026-10-26" })[0].mood,
    ).toBe(3);
  });
  it("agrega semanas incompletas sem sair do período e meses separadamente", () => {
    const points = chartPoints(entries, {
      period: "month",
      anchor: "2026-10-26",
    });
    expect(points[0].range.from).toBe("2026-10-01");
    expect(points.at(-1)?.range.to).toBe("2026-10-31");
    expect(points.reduce((sum, p) => sum + p.count, 0)).toBe(
      filterEntries(entries, {
        range: { from: "2026-10-01", to: "2026-10-31" },
      }).length,
    );
    expect(
      chartPoints(entries, { period: "half-year", anchor: "2026-10-26" }),
    ).toHaveLength(6);
  });
  it("combina pesquisa sem acentos, contexto, escala e ordenação", () => {
    expect(filterEntries(week, { query: "CANSACO" })).toHaveLength(3);
    expect(
      filterEntries(week, {
        query: "outubro",
        highStress: true,
        context: "FALTA_SONO",
      }),
    ).toHaveLength(1);
    expect(filterEntries(week, { lowMood: true })[0].mood).toBe(2);
    expect(filterEntries(week, { query: "2026-10-26" })).toHaveLength(1);
    expect(filterEntries(week, { order: "asc" })[0].id).toBe("demo-2026-10-26");
    expect(contextCounts(week)[0]).toEqual({
      id: "CANSACO",
      label: "Cansaço",
      count: 3,
    });
  });
});
