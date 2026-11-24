import { describe, expect, it } from "vitest";
import { criarLimitador } from "./limite";

describe("criarLimitador", () => {
  const T0 = 1_700_000_000_000;

  it("bloqueia acima do limite por minuto e recupera quando a janela avança", () => {
    const l = criarLimitador({ porMinuto: 3, porDia: 100 });
    for (let i = 0; i < 3; i++) {
      expect(l.verificar("a", T0 + i * 1000).permitido).toBe(true);
    }
    expect(l.verificar("a", T0 + 4000)).toEqual({
      permitido: false,
      motivo: "minuto",
    });
    // Passado um minuto sobre as primeiras mensagens, volta a haver margem.
    expect(l.verificar("a", T0 + 61_000).permitido).toBe(true);
  });

  it("bloqueia acima do limite diário e recupera ao fim de 24 horas", () => {
    const l = criarLimitador({ porMinuto: 1000, porDia: 5 });
    for (let i = 0; i < 5; i++) l.verificar("a", T0 + i * 120_000);
    expect(l.verificar("a", T0 + 10 * 120_000)).toEqual({
      permitido: false,
      motivo: "dia",
    });
    expect(l.verificar("a", T0 + 25 * 60 * 60 * 1000).permitido).toBe(true);
  });

  it("as contas são independentes", () => {
    const l = criarLimitador({ porMinuto: 1, porDia: 10 });
    expect(l.verificar("a", T0).permitido).toBe(true);
    expect(l.verificar("a", T0 + 1).permitido).toBe(false);
    expect(l.verificar("b", T0 + 1).permitido).toBe(true);
  });

  it("um pedido recusado não consome margem", () => {
    const l = criarLimitador({ porMinuto: 1, porDia: 10 });
    l.verificar("a", T0);
    for (let i = 0; i < 5; i++) l.verificar("a", T0 + 1000);
    expect(l.verificar("a", T0 + 61_000).permitido).toBe(true);
  });
});
