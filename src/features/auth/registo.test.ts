import { describe, expect, it } from "vitest";
import { validarRegisto } from "./registo";
import { usernameDeEmail, usernameLivre } from "@/lib/username";

const valido = {
  email: "maria@email.com",
  palavraPasse: "12345678",
  confirmacao: "12345678",
  consentimento: true,
};

describe("validarRegisto", () => {
  it("aceita um registo completo", () => {
    expect(validarRegisto(valido)).toEqual({});
    expect(validarRegisto({ ...valido, email: "  maria@email.com " })).toEqual({});
  });

  it("aponta cada campo inválido", () => {
    expect(
      validarRegisto({ email: "", palavraPasse: "", confirmacao: "", consentimento: false }),
    ).toEqual({
      email: "Indica o teu email.",
      palavraPasse: "A palavra-passe tem de ter pelo menos 8 caracteres.",
      confirmacao: "Repete a palavra-passe.",
      consentimento: expect.any(String),
    });
    expect(validarRegisto({ ...valido, email: "maria@email" }).email).toMatch(/válido/);
    expect(validarRegisto({ ...valido, palavraPasse: "1234567", confirmacao: "1234567" }))
      .toHaveProperty("palavraPasse");
    expect(validarRegisto({ ...valido, confirmacao: "12345679" }).confirmacao).toBe(
      "As palavras-passe não coincidem.",
    );
  });
});

describe("usernameDeEmail", () => {
  it("usa a parte local do email, sem acentos nem símbolos", () => {
    expect(usernameDeEmail("Maria.Silva@email.pt")).toBe("maria.silva");
    expect(usernameDeEmail("joão+cuidar@x.pt")).toBe("joaocuidar");
    expect(usernameDeEmail("_ana_@x.pt")).toBe("ana");
  });
  it("garante o mínimo de 3 caracteres e o máximo de 30", () => {
    expect(usernameDeEmail("jo@x.pt")).toBe("cuidador");
    expect(usernameDeEmail(`${"a".repeat(40)}@x.pt`)).toHaveLength(30);
  });
});

describe("usernameLivre", () => {
  it("acrescenta um número quando o nome já existe", async () => {
    const ocupados = new Set(["maria", "maria2"]);
    expect(await usernameLivre("maria", async (c) => ocupados.has(c))).toBe("maria3");
    expect(await usernameLivre("rui", async () => false)).toBe("rui");
  });
  it("respeita o máximo de 30 caracteres com sufixo", async () => {
    const base = "a".repeat(30);
    const nome = await usernameLivre(base, async (c) => c === base);
    expect(nome).toBe(`${"a".repeat(29)}2`);
  });
});
