import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSessionToken, verifySessionToken } from "./auth";
import { Role } from "@/generated/prisma/client";

afterEach(() => vi.unstubAllEnvs());

const session = { userId: "test", email: "test@example.test", role: Role.CUIDADOR };

describe("chave de assinatura das sessões", () => {
  it.each([undefined, "", "short"])("recusa uma chave ausente ou curta (%s)", async (key) => {
    vi.stubEnv("JWT_SECRET", key);
    await expect(createSessionToken(session)).rejects.toThrow("JWT_SECRET");
    await expect(verifySessionToken("invalid")).rejects.toThrow("JWT_SECRET");
  });

  it("valida a assinatura e invalida sessões após rotação da chave", async () => {
    vi.stubEnv("JWT_SECRET", randomBytes(32).toString("base64url"));
    const token = await createSessionToken(session);
    expect(await verifySessionToken(token)).toMatchObject(session);
    expect(await verifySessionToken(`${token}invalid`)).toBeNull();
    vi.stubEnv("JWT_SECRET", randomBytes(32).toString("base64url"));
    expect(await verifySessionToken(token)).toBeNull();
  });
});
