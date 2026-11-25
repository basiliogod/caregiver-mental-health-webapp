import { describe, expect, it } from "vitest";
import { mensagensInicio, type UltimoRegisto } from "./mensagens";

const agora = new Date("2026-11-25T15:00:00Z");
const registo = (over: Partial<UltimoRegisto>): UltimoRegisto => ({
  dataHora: new Date("2026-11-25T09:00:00Z"),
  nivel: "NEUTRO",
  nivelStress: 2,
  tagsContexto: [],
  ...over,
});
const pausa = (ultimoRegisto: UltimoRegisto | null) =>
  mensagensInicio({ nome: "Ana", ultimoRegisto, agora }).pausa;

describe("mensagensInicio", () => {
  it("cumprimenta pelo nome, ou sem nome quando não existe", () => {
    expect(
      mensagensInicio({ nome: "Ana", ultimoRegisto: null, agora }).saudacao,
    ).toBe(
      "Olá, Ana! Eu sou o Lume. Como te sentes hoje? Podes escrever-me aqui.",
    );
    expect(
      mensagensInicio({ nome: "  ", ultimoRegisto: null, agora }).saudacao,
    ).toMatch(/^Olá! Eu sou o Lume\./);
  });

  it("convida a registar quando ainda não há registo hoje (Lisboa)", () => {
    const convite = "Que tal registarmos como te sentes? Demora menos de 15 segundos.";
    expect(mensagensInicio({ nome: null, ultimoRegisto: null, agora }).registo).toBe(convite);
    expect(
      mensagensInicio({
        nome: null,
        ultimoRegisto: registo({ dataHora: new Date("2026-11-24T23:30:00Z") }),
        agora,
      }).registo,
    ).toBe(convite);
    expect(
      mensagensInicio({ nome: null, ultimoRegisto: registo({}), agora }).registo,
    ).toMatch(/^Já registaste como te sentes hoje\./);
  });

  it("ajusta a sugestão de pausa ao último registo recente", () => {
    expect(pausa(registo({ tagsContexto: ["FALTA_SONO"], nivelStress: 5 }))).toBe(
      "Reparei que andas cansado/a. Respiramos juntos durante 2 minutos?",
    );
    expect(pausa(registo({ nivelStress: 4 }))).toBe(
      "Reparei que o stress tem estado elevado. Respiramos juntos durante 2 minutos?",
    );
    expect(pausa(registo({ nivel: "BAIXO" }))).toBe(
      "Reparei que não tens estado bem. Respiramos juntos durante 2 minutos?",
    );
    expect(pausa(registo({ nivel: "BOM" }))).toBe(
      "Que tal uma pequena pausa? Respiramos juntos durante 2 minutos?",
    );
  });

  it("não usa registos antigos nem a ausência de registos", () => {
    const geral = "Que tal uma pequena pausa? Respiramos juntos durante 2 minutos?";
    expect(pausa(null)).toBe(geral);
    expect(
      pausa(
        registo({
          tagsContexto: ["CANSACO"],
          dataHora: new Date("2026-11-21T09:00:00Z"),
        }),
      ),
    ).toBe(geral);
  });
});
