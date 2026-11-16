import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { obterPasswordSeed } from "../../prisma/seed-password";

afterEach(() => vi.unstubAllEnvs());

describe("credencial do seed", () => {
  it.each([undefined, "", "short", " ".repeat(20), "á".repeat(37)])(
    "recusa uma credencial ausente ou inválida (%s)",
    (value) => {
      vi.stubEnv("SEED_PASSWORD", value);
      expect(() => obterPasswordSeed()).toThrow("SEED_PASSWORD");
    },
  );

  it("usa exclusivamente a credencial configurada no ambiente", () => {
    const password = randomBytes(32).toString("base64url");
    vi.stubEnv("SEED_PASSWORD", password);
    expect(obterPasswordSeed()).toBe(password);
  });
});
