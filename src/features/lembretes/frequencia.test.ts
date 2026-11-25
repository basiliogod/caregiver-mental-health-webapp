import { describe, expect, it } from "vitest";
import {
  diasDe,
  frequenciaDe,
  juntar,
  chaveLembrete,
  novoHorario,
  opcoesHorario,
  resumoLembrete,
} from "./frequencia";

describe("frequência dos lembretes", () => {
  it("reconhece frequências predefinidas em qualquer ordem", () => {
    expect(frequenciaDe([6, 5, 4, 3, 2, 1, 0])).toBe("diaria");
    expect(frequenciaDe([5, 1, 2, 3, 4])).toBe("dias-uteis");
    expect(frequenciaDe([1, 3, 5])).toBe("personalizada");
    expect(frequenciaDe([0, 1, 2, 3, 4, 5])).toBe("personalizada");
  });

  it("converte a frequência nos dias a guardar", () => {
    expect(diasDe("diaria", [])).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(diasDe("dias-uteis", [0])).toEqual([1, 2, 3, 4, 5]);
    expect(diasDe("personalizada", [0, 5, 1, 5])).toEqual([1, 5, 0]);
  });
});

describe("resumo do lembrete", () => {
  it("segue o texto do protótipo", () => {
    expect(
      resumoLembrete({
        frequenciaDias: [0, 1, 2, 3, 4, 5, 6],
        horarios: ["16:00", "10:30"],
      }),
    ).toBe("Diária · 10:30 e 16:00");
  });

  it("lista os dias de uma frequência personalizada", () => {
    expect(
      resumoLembrete({ frequenciaDias: [5, 0, 1, 3], horarios: ["09:00"] }),
    ).toBe("Seg, Qua, Sex e Dom · 09:00");
  });

  it("indica a pausa e a falta de dias", () => {
    expect(
      resumoLembrete({
        frequenciaDias: [1, 2, 3, 4, 5],
        horarios: ["09:00"],
        ativo: false,
      }),
    ).toBe("Dias úteis · 09:00 · Em pausa");
    expect(resumoLembrete({ frequenciaDias: [], horarios: ["09:00"] })).toBe(
      "Sem dias escolhidos · 09:00",
    );
  });

  it("junta itens à portuguesa", () => {
    expect(juntar(["a"])).toBe("a");
    expect(juntar(["a", "b", "c"])).toBe("a, b e c");
  });
});

describe("chave do formulário de edição", () => {
  it("muda quando o nome guardado muda", () => {
    const lembrete = {
      id: "1",
      descricao: "Pausa de 2 minutos",
      ativo: true,
      frequenciaDias: [1],
      horarios: ["09:00"],
    };
    expect(chaveLembrete({ ...lembrete, descricao: "Caminhada" })).not.toBe(
      chaveLembrete(lembrete),
    );
  });
});

describe("lista de horários", () => {
  it("oferece meias horas e preserva horários fora da grelha", () => {
    const opcoes = opcoesHorario(["10:15"]);
    expect(opcoes).toHaveLength(49);
    expect(opcoes.slice(0, 2)).toEqual(["00:00", "00:30"]);
    expect(opcoes.indexOf("10:15")).toBe(opcoes.indexOf("10:00") + 1);
  });

  it("propõe as 09:00 para um horário novo, ou a hora livre seguinte", () => {
    expect(novoHorario([])).toBe("09:00");
    expect(novoHorario(["09:00"])).toBe("10:00");
    expect(novoHorario(["09:00", "10:00", "11:00"])).toBe("12:00");
  });
});
