import { describe, expect, it } from "vitest";
import {
  RITMO_4_6,
  calcularFaseRitmo,
  duracaoCiclo,
  duracaoRitmo,
  escalaDoGuia,
} from "./ritmo";

// A fórmula que o temporizador da micropausa usava antes de passar a usar este módulo.
function formulaAntiga(decorrido: number) {
  const fase = decorrido % 10;
  const aInspirar = fase < 4;
  return {
    rotulo: aInspirar ? "Inspira suavemente" : "Expira devagar",
    escala: fase < 4 ? 0.88 + (fase / 4) * 0.18 : 1.06 - ((fase - 4) / 6) * 0.18,
  };
}

describe("calcularFaseRitmo", () => {
  it("reproduz exatamente o temporizador anterior em todos os segundos", () => {
    for (let s = 0; s < 130; s++) {
      const novo = calcularFaseRitmo(s, RITMO_4_6.fases);
      const antigo = formulaAntiga(s);
      expect(novo.rotulo).toBe(antigo.rotulo);
      expect(novo.escala).toBeCloseTo(antigo.escala, 10);
    }
  });

  it("a escala cresce a inspirar, atinge o máximo e desce a expirar", () => {
    const escalas = Array.from({ length: 10 }, (_, s) =>
      calcularFaseRitmo(s, RITMO_4_6.fases).escala,
    );
    expect(escalas[0]).toBeCloseTo(0.88);
    expect(escalas[3]).toBeLessThan(1.06);
    expect(escalas[4]).toBeCloseTo(1.06);
    expect(escalas[9]).toBeGreaterThan(0.88);
    expect(escalas[9]).toBeLessThan(escalas[5]);
  });

  it("fases do meio mantêm o máximo (ex.: inspirar, suster, expirar)", () => {
    const fases = [
      { rotulo: "Inspira", segundos: 4 },
      { rotulo: "Sustém", segundos: 2 },
      { rotulo: "Expira", segundos: 4 },
    ];
    expect(calcularFaseRitmo(4, fases)).toMatchObject({ indice: 1, rotulo: "Sustém", escala: 1.06 });
    expect(calcularFaseRitmo(5, fases).escala).toBe(1.06);
    expect(calcularFaseRitmo(6, fases)).toMatchObject({ indice: 2, rotulo: "Expira" });
  });

  it("repete-se a cada ciclo e tolera valores inválidos", () => {
    expect(calcularFaseRitmo(10, RITMO_4_6.fases).rotulo).toBe("Inspira suavemente");
    expect(calcularFaseRitmo(-5, RITMO_4_6.fases).escala).toBeCloseTo(0.88);
    expect(calcularFaseRitmo(3, [])).toEqual({ indice: -1, rotulo: "", escala: 0.88 });
  });
});

describe("escalaDoGuia", () => {
  const fases = RITMO_4_6.fases;

  it("cresce em todos os segundos de inspiração e diminui em todos os de expiração", () => {
    for (let s = 0; s < 10; s++) {
      const rotulo = calcularFaseRitmo(s, fases).rotulo;
      const inicio = s === 0 ? 0.88 : escalaDoGuia(s - 1, fases, true);
      const alvo = escalaDoGuia(s, fases, true);
      if (rotulo === "Inspira suavemente") expect(alvo).toBeGreaterThan(inicio);
      else expect(alvo).toBeLessThan(inicio);
    }
  });

  it("no 1.º segundo da expiração o círculo já diminui", () => {
    expect(escalaDoGuia(4, fases, true)).toBeLessThan(escalaDoGuia(3, fases, true));
  });

  it("em pausa mantém a escala do segundo atual", () => {
    expect(escalaDoGuia(3, fases, false)).toBe(calcularFaseRitmo(3, fases).escala);
  });
});

describe("duração", () => {
  it("o ritmo 4-6 tem ciclos de 10 s e 5 ciclos (50 s)", () => {
    expect(duracaoCiclo(RITMO_4_6.fases)).toBe(10);
    expect(duracaoRitmo(RITMO_4_6)).toBe(50);
  });
});
