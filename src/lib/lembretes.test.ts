import { describe, expect, it } from "vitest";
import { MAX_HORARIOS, MAX_NOME, validarLembrete } from "./lembretes";

const base = {
  descricao: "Pausa de 2 minutos",
  ativo: true,
  frequenciaDias: [1, 2, 3, 4, 5],
  horarios: ["09:00"],
};

describe("validarLembrete", () => {
  it("aceita entre 1 e 4 horários distintos", () => {
    expect(validarLembrete(base)).toBe(true);
    expect(
      validarLembrete({
        ...base,
        horarios: ["09:00", "12:00", "15:00", "18:00"],
      }),
    ).toBe(true);
  });

  it("exige um nome, até 60 caracteres", () => {
    expect(MAX_NOME).toBe(60);
    expect(validarLembrete({ ...base, descricao: "a".repeat(60) })).toBe(true);
    expect(validarLembrete({ ...base, descricao: "a".repeat(61) })).toBe(false);
    expect(validarLembrete({ ...base, descricao: "   " })).toBe(false);
  });

  it("rejeita lembretes sem horários, com mais de 4 ou repetidos", () => {
    expect(MAX_HORARIOS).toBe(4);
    expect(validarLembrete({ ...base, horarios: [] })).toBe(false);
    expect(
      validarLembrete({
        ...base,
        horarios: ["09:00", "10:00", "11:00", "12:00", "13:00"],
      }),
    ).toBe(false);
    expect(validarLembrete({ ...base, horarios: ["09:00", "09:00"] })).toBe(
      false,
    );
  });
});
