import { describe, expect, it } from "vitest";
import { diasDesde, janela14Dias } from "./format";
import {
  isTelefoneValido,
  toRecursoPayload,
  validateRecurso,
  type RecursoFormValues,
} from "./validation";

const VALID: RecursoFormValues = {
  nome: "Associação de Cuidadores",
  categoria: "ASSOCIACAO_CUIDADORES",
  contactoTelefonico: "912 345 678",
  horario: "Seg–Sex · 9h–18h",
  morada: "Rua das Flores, 10, Braga",
};

describe("validateRecurso", () => {
  it("aceita um recurso completo", () => {
    expect(validateRecurso(VALID)).toEqual({});
  });

  it("assinala o estado inválido do protótipo", () => {
    expect(
      validateRecurso({
        ...VALID,
        categoria: "",
        contactoTelefonico: "91 234",
        morada: "  ",
      }),
    ).toEqual({
      categoria: "Seleciona uma categoria",
      contactoTelefonico: "Número de telefone inválido",
      morada: "Campo obrigatório",
    });
  });

  it("exige todos os campos", () => {
    expect(
      Object.keys(
        validateRecurso({
          nome: "",
          categoria: "",
          contactoTelefonico: "",
          horario: "",
          morada: "",
        }),
      ),
    ).toEqual(["nome", "categoria", "contactoTelefonico", "horario", "morada"]);
  });

  it("guarda o horário como descrição e a morada como localização", () => {
    expect(toRecursoPayload({ ...VALID, nome: "  Nome  " })).toEqual({
      nome: "Nome",
      categoria: "ASSOCIACAO_CUIDADORES",
      contactoTelefonico: "912 345 678",
      descricao: "Seg–Sex · 9h–18h",
      localizacao: "Rua das Flores, 10, Braga",
    });
  });
});

describe("isTelefoneValido", () => {
  it.each(["912345678", "+351 253 123 456", "112", "1411", "116 123"])(
    "aceita %s",
    (value) => expect(isTelefoneValido(value)).toBe(true),
  );
  it.each(["91 234", "12345678", "abc", "9123456789", "012345678"])(
    "rejeita %s",
    (value) => expect(isTelefoneValido(value)).toBe(false),
  );
});

describe("formatação do painel de risco", () => {
  const now = new Date("2026-11-16T12:00:00Z");

  it("descreve a distância em dias", () => {
    expect(diasDesde(null, now)).toBe("sem registos");
    expect(diasDesde("2026-11-16T08:00:00Z", now)).toBe("hoje");
    expect(diasDesde("2026-11-15T08:00:00Z", now)).toBe("há 1 dia");
    expect(diasDesde("2026-11-07T08:00:00Z", now)).toBe("há 9 dias");
  });

  it("preenche 14 dias e deixa vazios os dias sem registo", () => {
    const dias = janela14Dias(
      [
        { data: "2026-11-03", humor: 4, stress: 2 },
        { data: "2026-11-16", humor: 1.5, stress: 5 },
        { data: "2026-10-01", humor: 5, stress: 1 },
      ],
      now,
    );
    expect(dias).toHaveLength(14);
    expect(dias[0]).toEqual({ data: "2026-11-03", humor: 4 });
    expect(dias[13]).toEqual({ data: "2026-11-16", humor: 1.5 });
    expect(dias.filter((dia) => dia.humor !== null)).toHaveLength(2);
  });
});
