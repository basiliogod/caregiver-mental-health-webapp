import { describe, expect, it } from "vitest";
import { CONTEXTS, MOODS, STRESS, OTHER_CONTEXTS, OTHER_CONTEXT_MAX_LENGTH } from "@/lib/bem-estar/catalog";
import { parseCreate, parseFilters, presentEntry, statistics } from "@/lib/bem-estar/domain";
import { suggestedContextGroup, visibleContexts } from "./context-suggestions";

describe("sugestões de contextos", () => {
  for (const mood of MOODS) for (const stress of STRESS) {
    it(`humor ${mood.value} e stress ${stress.value}`, () => {
      const expected = mood.value >= 4 && stress.value <= 2 ? "positive"
        : mood.value <= 2 && stress.value >= 4 ? "difficulty" : null;
      const group = suggestedContextGroup(mood.value, stress.value);
      expect(group).toBe(expected);
      const options = visibleContexts(CONTEXTS, group, false, []);
      expect(options).toHaveLength(expected === null ? 20 : 10);
      expect(options.filter(c => c.id === "OUTRO")).toHaveLength(expected === "positive" ? 0 : 1);
      expect(options.filter(c => c.id === "OUTRO_POSITIVO")).toHaveLength(expected === "difficulty" ? 0 : 1);
      expect(visibleContexts(CONTEXTS, group, true, [])).toHaveLength(20);
    });
  }

  it("mantém escolhas fora das sugestões e permite removê-las", () => {
    expect(visibleContexts(CONTEXTS, "positive", false, ["CANSACO", "DESCANSO"]))
      .toHaveLength(11);
    expect(visibleContexts(CONTEXTS, "difficulty", false, ["CANSACO", "DESCANSO"]))
      .toHaveLength(11);
    expect(visibleContexts(CONTEXTS, "difficulty", false, ["CANSACO"]))
      .toHaveLength(10);
    expect(suggestedContextGroup(null, 2)).toBeNull();
    expect(suggestedContextGroup(4, null)).toBeNull();
  });
});

describe("novos contextos no contrato e apresentação", () => {
  it("aceita, filtra, apresenta e conta cada contexto, incluindo os antigos", () => {
    expect(CONTEXTS.filter(c => c.group === "positive")).toHaveLength(10);
    expect(CONTEXTS.filter(c => c.group === "difficulty")).toHaveLength(10);
    for (const context of CONTEXTS) {
      const input = parseCreate({ nivel: "BOM", nivelStress: 2, tagsContexto: [context.id] });
      expect(input.tagsContexto).toEqual([context.id]);
      expect(parseFilters(new URLSearchParams({ context: context.id })).context).toBe(context.id);
      const entry = presentEntry({
        id: context.id, cuidadorId: "test", nivel: "BOM", nivelStress: 2,
        dataHora: new Date("2026-11-18T12:00:00Z"),
        tagsContexto: input.tagsContexto, notasOpcionais: null,
        outroContextoPositivo: null, outroContextoNegativo: null,
      });
      expect(entry.contextLabels).toEqual([context.label]);
      expect(statistics([entry], { period: "week", anchor: "2026-11-18" })
        .contextosMaisRegistados).toEqual([expect.objectContaining({ label: context.label, count: 1 })]);
    }
  });
});

describe("descrições de Outro", () => {
  for (const other of OTHER_CONTEXTS) {
    const base = { nivel: "BOM", nivelStress: 2, tagsContexto: [other.id] };
    it(`${other.id}: normaliza, preserva nota e apresenta a descrição`, () => {
      const input = parseCreate({ ...base, [other.field]: "  Um contexto diferente  ", notasOpcionais: "Nota pessoal" });
      expect(input[other.field]).toBe("Um contexto diferente");
      expect(input.notasOpcionais).toBe("Nota pessoal");
      const view = presentEntry({
        ...input, id: "other", cuidadorId: "test", dataHora: new Date("2026-11-18T12:00:00Z"),
      });
      expect(view.contextLabels).toEqual([`${other.choiceLabel}: Um contexto diferente`]);
      expect(parseCreate({ ...base, [other.field]: "  " })[other.field]).toBeNull();
      expect(parseCreate(base)[other.field]).toBeNull();
      expect(() => parseCreate({ ...base, tagsContexto: [], [other.field]: "Descrição sem seleção" })).toThrow();
      expect(parseCreate({ ...base, [other.field]: "a".repeat(OTHER_CONTEXT_MAX_LENGTH) })[other.field]).toHaveLength(OTHER_CONTEXT_MAX_LENGTH);
    });
    it.each([true, 1, [], {}, "a".repeat(OTHER_CONTEXT_MAX_LENGTH + 1)])(`${other.id}: rejeita descrição inválida %j`, value => {
      expect(() => parseCreate({ ...base, [other.field]: value })).toThrow();
    });
  }
});
