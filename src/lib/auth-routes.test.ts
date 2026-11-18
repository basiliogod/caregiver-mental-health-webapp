import { describe, expect, it } from "vitest";
import { destinationFor, homeFor, loginUrl } from "./auth-routes";

describe("destinationFor", () => {
  it("envia cada papel para a sua área por omissão", () => {
    expect(destinationFor("CUIDADOR", null)).toBe(homeFor("CUIDADOR"));
    expect(destinationFor("ADMINISTRADOR", undefined)).toBe(
      homeFor("ADMINISTRADOR"),
    );
  });

  it("respeita destinos internos da área do papel", () => {
    expect(destinationFor("CUIDADOR", "/bem-estar/historico?x=1")).toBe(
      "/bem-estar/historico?x=1",
    );
    expect(destinationFor("ADMINISTRADOR", "/admin/cuidadores-risco")).toBe(
      "/admin/cuidadores-risco",
    );
  });

  it("rejeita destinos de outra área, externos ou de API", () => {
    expect(destinationFor("CUIDADOR", "/admin/recursos")).toBe("/bem-estar");
    expect(destinationFor("ADMINISTRADOR", "/bem-estar")).toBe(
      "/admin/recursos",
    );
    expect(destinationFor("CUIDADOR", "//evil.example")).toBe("/bem-estar");
    expect(destinationFor("CUIDADOR", "/\\evil.example")).toBe("/bem-estar");
    expect(destinationFor("CUIDADOR", "https://evil.example")).toBe(
      "/bem-estar",
    );
    expect(destinationFor("CUIDADOR", "/api/humor")).toBe("/bem-estar");
    expect(destinationFor("ADMINISTRADOR", "/login")).toBe("/admin/recursos");
  });
});

describe("loginUrl", () => {
  it("codifica o destino de regresso", () => {
    expect(loginUrl()).toBe("/login");
    expect(loginUrl("/admin/recursos?q=a b")).toBe(
      "/login?next=%2Fadmin%2Frecursos%3Fq%3Da%20b",
    );
  });
});
