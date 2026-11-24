import { describe, expect, it } from "vitest";
import { contextoTemporal, extensaoSugerida } from "./estilo";

describe("contextoTemporal", () => {
  it.each([
    ["2026-11-23T03:30:00Z", "madrugada", "segunda-feira"],
    ["2026-11-23T08:00:00Z", "manha", "segunda-feira"],
    ["2026-11-23T14:00:00Z", "tarde", "segunda-feira"],
    ["2026-11-23T21:30:00Z", "noite", "segunda-feira"],
  ])("%s → %s", (iso, periodo, dia) => {
    // Em novembro, Lisboa está em UTC+0.
    expect(contextoTemporal(new Date(iso))).toEqual({ periodo, diaDaSemana: dia });
  });

  it("usa a hora de Lisboa (verão: UTC+1)", () => {
    // 23:30 UTC de 10 de julho já é 00:30 de sábado em Lisboa: madrugada.
    expect(contextoTemporal(new Date("2026-07-10T23:30:00Z"))).toEqual({
      periodo: "madrugada",
      diaDaSemana: "sábado",
    });
  });

  it("as 6 h começam a manhã e as 19 h a noite", () => {
    expect(contextoTemporal(new Date("2026-11-23T06:00:00Z")).periodo).toBe("manha");
    expect(contextoTemporal(new Date("2026-11-23T18:59:00Z")).periodo).toBe("tarde");
    expect(contextoTemporal(new Date("2026-11-23T19:00:00Z")).periodo).toBe("noite");
  });
});

describe("extensaoSugerida", () => {
  it("escala com o tamanho da mensagem", () => {
    expect(extensaoSugerida("Estou cansado")).toBe("1 a 2 frases");
    expect(extensaoSugerida("x".repeat(61))).toBe("2 a 3 frases");
    expect(extensaoSugerida("x".repeat(301))).toBe("até 2 parágrafos curtos");
  });
});
