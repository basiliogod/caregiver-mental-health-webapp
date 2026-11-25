import { describe, expect, it } from "vitest";
import {
  filtrarRecursos,
  filtrosDisponiveis,
  subtituloRecurso,
  telHref,
  type RecursoApoio,
} from "./recursos";

const recurso = (over: Partial<RecursoApoio>): RecursoApoio => ({
  id: "1",
  nome: "Recurso",
  categoria: "APOIO_PSICOLOGICO",
  contactoTelefonico: "800 000 000",
  localizacao: null,
  horario: null,
  ...over,
});

const recursos = [
  recurso({ id: "a", nome: "Linha de apoio psicológico", localizacao: "Nacional" }),
  recurso({
    id: "b",
    nome: "Associação de Cuidadores",
    categoria: "ASSOCIACAO_CUIDADORES",
    localizacao: "Aveiro",
  }),
  recurso({
    id: "c",
    nome: "Apoio domiciliário Sénior",
    categoria: "SERVICO_SOCIAL",
    localizacao: "Ílhavo",
    horario: "Seg–Sáb · 08:00–20:00",
  }),
];

describe("filtrarRecursos", () => {
  it("devolve todos sem pesquisa nem categoria", () => {
    expect(
      filtrarRecursos(recursos, { pesquisa: "  ", categoria: "TODOS" }),
    ).toHaveLength(3);
  });

  it("filtra por categoria", () => {
    expect(
      filtrarRecursos(recursos, {
        pesquisa: "",
        categoria: "ASSOCIACAO_CUIDADORES",
      }).map((r) => r.id),
    ).toEqual(["b"]);
  });

  it("ignora acentos e maiúsculas e exige todos os termos", () => {
    const ids = (pesquisa: string) =>
      filtrarRecursos(recursos, { pesquisa, categoria: "TODOS" }).map(
        (r) => r.id,
      );
    expect(ids("DOMICILIARIO")).toEqual(["c"]);
    expect(ids("ilhavo senior")).toEqual(["c"]);
    expect(ids("apoio aveiro")).toEqual([]);
    // O rótulo da categoria também é pesquisável.
    expect(ids("associações locais")).toEqual(["b"]);
  });

  it("combina pesquisa e categoria", () => {
    expect(
      filtrarRecursos(recursos, {
        pesquisa: "apoio",
        categoria: "APOIO_PSICOLOGICO",
      }).map((r) => r.id),
    ).toEqual(["a"]);
  });
});

describe("filtrosDisponiveis", () => {
  it("mostra os filtros do protótipo", () => {
    expect(filtrosDisponiveis([]).map((f) => f.label)).toEqual([
      "Todos",
      "Apoio psicológico",
      "Associações locais",
      "Apoio domiciliário",
    ]);
  });

  it("acrescenta linhas de emergência apenas quando existem", () => {
    expect(
      filtrosDisponiveis([{ categoria: "LINHA_EMERGENCIA" }]).map(
        (f) => f.label,
      ),
    ).toContain("Linhas de emergência");
  });
});

describe("subtituloRecurso", () => {
  it("junta categoria e localização", () => {
    expect(subtituloRecurso(recursos[0])).toBe("Apoio psicológico · Nacional");
    expect(
      subtituloRecurso({ categoria: "SERVICO_SOCIAL", localizacao: null }),
    ).toBe("Apoio domiciliário");
  });
});

describe("telHref", () => {
  it("remove separadores e mantém o indicativo", () => {
    expect(telHref("800 200 434")).toBe("tel:800200434");
    expect(telHref("+351 234-567 890")).toBe("tel:+351234567890");
    expect(telHref("(+351) 21 000 0000")).toBe("tel:+351210000000");
  });
});
