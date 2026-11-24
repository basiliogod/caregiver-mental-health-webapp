import { describe, expect, it } from "vitest";
import { INATIVIDADE_MS, conversaExpirada } from "./sessao";

describe("conversaExpirada", () => {
  const T0 = 1_700_000_000_000;
  const ultima = new Date(T0);

  it("mantém a conversa até ao limite de inatividade", () => {
    expect(conversaExpirada(ultima, T0 + 29 * 60_000)).toBe(false);
    expect(conversaExpirada(ultima, T0 + INATIVIDADE_MS)).toBe(false);
  });

  it("expira depois do limite de inatividade", () => {
    expect(conversaExpirada(ultima, T0 + 31 * 60_000)).toBe(true);
  });
});
