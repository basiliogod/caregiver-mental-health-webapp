import { describe, expect, it } from "vitest";
import {
  adicionarDoenca,
  alternarSugestao,
  descricaoPessoa,
  guardarZona,
  payloadDe,
  removerZona,
  resumoSaude,
  temSugestao,
  validarDados,
} from "./pessoa";
import { rotuloData, tituloConversa, tituloRegisto } from "./historico";

describe("validarDados", () => {
  it("aceita dados completos", () => {
    expect(validarDados({ nome: "Maria", idade: "82", sexo: "FEMININO" })).toEqual({});
    expect(validarDados({ nome: "Zé", idade: "0", sexo: "OUTRO" })).toEqual({});
  });
  it("aponta cada campo em falta ou inválido", () => {
    expect(validarDados({ nome: " M ", idade: "131", sexo: null })).toEqual({
      nome: expect.any(String),
      idade: expect.any(String),
      sexo: expect.any(String),
    });
    expect(validarDados({ nome: "Maria", idade: "8.5", sexo: "FEMININO" }).idade).toBeDefined();
    expect(validarDados({ nome: "Maria", idade: "", sexo: "FEMININO" }).idade).toBeDefined();
  });
});

describe("descrições", () => {
  it("resume idade, sexo e saúde", () => {
    expect(descricaoPessoa({ idade: 82, sexo: "FEMININO" })).toBe("82 anos · Feminino");
    expect(descricaoPessoa({ idade: 1, sexo: "OUTRO" })).toBe("1 ano");
    expect(resumoSaude({ problemasFisicos: [1, 2], doencas: [1, 2, 3] })).toBe(
      "2 zonas do corpo · 3 doenças",
    );
    expect(resumoSaude({ problemasFisicos: [1], doencas: [] })).toBe(
      "1 zona do corpo · 0 doenças",
    );
  });
});

describe("zonas", () => {
  it("guarda, substitui e ordena pela silhueta", () => {
    let zonas = guardarZona([], "Pernas", " Dificuldade em andar ");
    zonas = guardarZona(zonas, "Braços", "Tremores");
    expect(zonas.map((z) => z.zona)).toEqual(["Braços", "Pernas"]);
    expect(zonas[1].observacao).toBe("Dificuldade em andar");
    zonas = guardarZona(zonas, "Braços", "Fraqueza");
    expect(zonas).toHaveLength(2);
    expect(zonas[0].observacao).toBe("Fraqueza");
    expect(removerZona(zonas, "Braços").map((z) => z.zona)).toEqual(["Pernas"]);
  });

  it("as sugestões acrescentam e retiram termos", () => {
    let texto = alternarSugestao("", "Dor");
    expect(texto).toBe("Dor");
    texto = alternarSugestao("Tremores na mão direita", "Fraqueza");
    expect(texto).toBe("Tremores na mão direita; Fraqueza");
    expect(temSugestao(texto, "fraqueza")).toBe(true);
    expect(alternarSugestao(texto, "Fraqueza")).toBe("Tremores na mão direita");
  });
});

describe("doenças", () => {
  it("não repete doenças", () => {
    let doencas = adicionarDoenca([], "  Diabetes   tipo 2 ");
    doencas = adicionarDoenca(doencas, "diabetes tipo 2");
    doencas = adicionarDoenca(doencas, "AVC");
    doencas = adicionarDoenca(doencas, "  ");
    expect(doencas).toEqual(["Diabetes tipo 2", "AVC"]);
  });
});

describe("payloadDe", () => {
  it("converte o rascunho para a API", () => {
    expect(
      payloadDe({
        nome: " Maria ",
        idade: "82",
        sexo: "FEMININO",
        zonas: [{ zona: "Braços", observacao: "Tremores" }],
        doencas: ["AVC"],
      }),
    ).toEqual({
      nome: "Maria",
      idade: 82,
      sexo: "FEMININO",
      problemasFisicos: [{ zona: "Braços", observacao: "Tremores" }],
      doencas: ["AVC"],
    });
  });
});

describe("histórico", () => {
  const agora = new Date("2026-11-25T15:00:00Z");
  it("rotula hoje, ontem e outras datas na hora de Lisboa", () => {
    expect(rotuloData(new Date("2026-11-25T21:40:00Z"), agora)).toBe("Hoje · 21:40");
    expect(rotuloData(new Date("2026-11-24T08:15:00Z"), agora)).toBe("Ontem · 08:15");
    // 28 out às 22:05 UTC: horário de inverno, mesma hora em Lisboa.
    expect(rotuloData(new Date("2026-10-28T22:05:00Z"), agora)).toBe("28 out · 22:05");
    // Verão: Lisboa está em UTC+1.
    expect(rotuloData(new Date("2026-07-03T09:00:00Z"), agora)).toBe("3 jul · 10:00");
    expect(rotuloData(new Date("2025-10-28T22:05:00Z"), agora)).toBe("28 out 2025 · 22:05");
  });

  it("dá título às conversas e registos", () => {
    expect(tituloConversa("Estou exausto")).toBe("«Estou exausto»");
    expect(tituloConversa("a".repeat(60))).toBe(`«${"a".repeat(40)}…»`);
    expect(tituloConversa(null)).toBe("Conversa sem mensagens");
    expect(tituloRegisto({ nivel: "BOM", nivelStress: 3 })).toBe(
      "Humor: Bem · Stress: Moderado",
    );
  });
});
