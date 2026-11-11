import { describe, expect, it } from "vitest";
import {
  createMockRepository,
  STORAGE_KEY,
  type StorageAdapter,
} from "./mock-repository";
import { makeFixtures } from "./fixtures";
const input = {
  mood: 4 as const,
  stress: 2 as const,
  contextIds: [],
  note: " Uma pausa ",
};
function memory() {
  const data = new Map<string, string>();
  return {
    data,
    storage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    } satisfies StorageAdapter,
  };
}
describe("repositório mock", () => {
  it("cria com data real injetável, persiste, relê e elimina", async () => {
    const { storage } = memory(),
      options = {
        seed: () => [],
        now: () => new Date("2026-11-11T10:00:00Z"),
        id: () => "new",
      };
    const repo = createMockRepository(() => storage, options);
    expect(await repo.listEntries()).toEqual({ ok: true, data: [] });
    const saved = await repo.createEntry(input);
    expect(saved.ok).toBe(true);
    if (saved.ok) {
      expect(saved.data.note).toBe("Uma pausa");
      expect(saved.data.recordedAt).toBe("2026-11-11T10:00:00.000Z");
    }
    const restored = createMockRepository(() => storage);
    expect(await restored.getEntry("new")).toEqual(saved);
    expect(await restored.deleteEntry("new")).toEqual({ ok: true, data: null });
    expect(await restored.listEntries()).toEqual({ ok: true, data: [] });
    expect((await restored.getEntry("new")).ok).toBe(false);
  });
  it("não altera dados quando a gravação ou eliminação falham", async () => {
    const { storage } = memory();
    await createMockRepository(() => storage).createEntry(input);
    const previous = storage.getItem(STORAGE_KEY);
    const broken = createMockRepository(() => ({
      ...storage,
      setItem: () => {
        throw new Error("quota");
      },
    }));
    expect((await broken.createEntry(input)).ok).toBe(false);
    expect((await broken.deleteEntry(makeFixtures()[0].id)).ok).toBe(false);
    expect(storage.getItem(STORAGE_KEY)).toBe(previous);
  });
  it("não substitui dados inválidos ou de versão desconhecida", async () => {
    const { data, storage } = memory();
    data.set(STORAGE_KEY, '{"version":2}');
    const repo = createMockRepository(() => storage);
    expect((await repo.listEntries()).ok).toBe(false);
    expect((await repo.createEntry(input)).ok).toBe(false);
    expect(data.get(STORAGE_KEY)).toBe('{"version":2}');
  });
  it("recupera de erro de leitura sem substituir o armazenamento", async () => {
    const { storage } = memory();
    let fail = true;
    const repo = createMockRepository(() => {
      if (fail) throw new Error("blocked");
      return storage;
    });
    expect((await repo.listEntries()).ok).toBe(false);
    fail = false;
    expect((await repo.listEntries()).ok).toBe(true);
  });
  it("valida valores e preferências e preserva preferências após mutações", async () => {
    const { storage } = memory(),
      repo = createMockRepository(() => storage);
    expect((await repo.savePreferences(["week", "week", "month"])).ok).toBe(
      false,
    );
    expect(
      (await repo.savePreferences(["fortnight", "two-months", "half-year"])).ok,
    ).toBe(true);
    await repo.createEntry(input);
    expect(await repo.getPreferences()).toEqual({
      ok: true,
      data: ["fortnight", "two-months", "half-year"],
    });
  });
  it("rejeita entradas persistidas com notas ou contextos inválidos", async () => {
    const { data, storage } = memory();
    data.set(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        preferences: ["week", "month", "quarter"],
        entries: [{ ...makeFixtures()[0], contextIds: ["invalid"] }],
      }),
    );
    expect((await createMockRepository(() => storage).listEntries()).ok).toBe(
      false,
    );
  });
});
