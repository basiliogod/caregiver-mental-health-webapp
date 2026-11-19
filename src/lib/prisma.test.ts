import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const { TestClient } = vi.hoisted(() => ({
  TestClient: class {
    $disconnect = vi.fn().mockResolvedValue(undefined);
  },
}));

const clients: InstanceType<typeof TestClient>[] = [];
beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "development");
  // Keep the generated constructor stable while reloading the connection module.
  vi.doMock("@/generated/prisma/client", () => ({ PrismaClient: TestClient }));
  vi.stubGlobal("prisma", undefined);
  vi.stubGlobal("prismaConstructor", undefined);
});
afterEach(async () => {
  await Promise.all(clients.splice(0).map(client => client.$disconnect()));
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.doUnmock("@/generated/prisma/client");
});

describe("instância Prisma durante hot reload", () => {
  it("substitui um cliente gerado anteriormente e fecha a instância antiga", async () => {
    const previous = { $disconnect: vi.fn().mockResolvedValue(undefined) };
    vi.stubGlobal("prisma", previous);
    const { prisma } = await import("./prisma");
    expect(prisma).toBeInstanceOf(TestClient);
    expect(prisma).not.toBe(previous);
    expect((globalThis as unknown as { prisma: unknown }).prisma).toBe(prisma);
    expect((globalThis as unknown as { prismaConstructor: unknown }).prismaConstructor).toBe(TestClient);
    expect(previous.$disconnect).toHaveBeenCalledOnce();
  });

  it("reutiliza o cliente quando o código gerado é o mesmo", async () => {
    const previous = new TestClient();
    clients.push(previous);
    vi.stubGlobal("prisma", previous);
    vi.stubGlobal("prismaConstructor", TestClient);
    const { prisma } = await import("./prisma");
    expect(prisma).toBe(previous);
    expect(previous.$disconnect).not.toHaveBeenCalled();
  });

  it("não reutiliza nem substitui a variável global em produção", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const previous = { $disconnect: vi.fn() };
    vi.stubGlobal("prisma", previous);
    const { prisma } = await import("./prisma");
    expect(prisma).toBeInstanceOf(TestClient);
    expect((globalThis as unknown as { prisma: unknown }).prisma).toBe(previous);
    expect(previous.$disconnect).not.toHaveBeenCalled();
  });
});
