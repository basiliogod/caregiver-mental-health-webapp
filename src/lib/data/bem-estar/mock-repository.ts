import {
  CONTEXTS,
  DEFAULT_PREFERENCES,
  PERIODS,
} from "@/features/bem-estar/content";
import { filterEntries, isDateKey } from "@/features/bem-estar/selectors";
import type {
  CreateMoodEntryInput,
  MoodEntry,
  PeriodPreferences,
  Result,
} from "@/features/bem-estar/types";
import type { WellbeingRepository } from "./contracts";
import { makeFixtures } from "./fixtures";

export const STORAGE_KEY = "cqc.wellbeing.v1";
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
interface StoredData {
  version: 1;
  entries: MoodEntry[];
  preferences: PeriodPreferences;
}
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;
const isScore = (v: unknown) =>
  typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5;
export function validInput(v: unknown): v is CreateMoodEntryInput {
  return (
    isRecord(v) &&
    isScore(v.mood) &&
    isScore(v.stress) &&
    typeof v.note === "string" &&
    Array.isArray(v.contextIds) &&
    v.contextIds.every((id) => CONTEXTS.some((c) => c.id === id)) &&
    new Set(v.contextIds).size === v.contextIds.length
  );
}
export function validPreferences(v: unknown): v is PeriodPreferences {
  return (
    Array.isArray(v) &&
    v.length === 3 &&
    new Set(v).size === 3 &&
    v.every((p) => PERIODS.some((option) => option.value === p))
  );
}
export function validStoredData(v: unknown): v is StoredData {
  return (
    isRecord(v) &&
    v.version === 1 &&
    validPreferences(v.preferences) &&
    Array.isArray(v.entries) &&
    v.entries.every(
      (e) =>
        isRecord(e) &&
        typeof e.id === "string" &&
        e.id.length > 0 &&
        typeof e.recordedAt === "string" &&
        /^\d{4}-\d{2}-\d{2}T/.test(e.recordedAt) &&
        Number.isFinite(Date.parse(e.recordedAt)) &&
        isDateKey(e.recordedAt.slice(0, 10)) &&
        validInput(e),
    ) &&
    new Set(v.entries.map((e) => e.id)).size === v.entries.length
  );
}
export function createMockRepository(
  storage: () => StorageAdapter,
  options: {
    seed?: () => MoodEntry[];
    before?: (operation: string) => Promise<void>;
    now?: () => Date;
    id?: () => string;
  } = {},
): WellbeingRepository {
  const failure = <T>(
    code: "storage" | "invalid" | "not-found",
    message: string,
  ): Result<T> => ({ ok: false, error: { code, message } });
  async function run<T>(
    operation: string,
    action: (data: StoredData, adapter: StorageAdapter) => Result<T>,
  ): Promise<Result<T>> {
    try {
      await options.before?.(operation);
      const adapter = storage(),
        raw = adapter.getItem(STORAGE_KEY);
      let data: StoredData;
      if (raw === null)
        data = {
          version: 1,
          entries: (options.seed ?? makeFixtures)(),
          preferences: [...DEFAULT_PREFERENCES],
        };
      else {
        const parsed: unknown = JSON.parse(raw);
        if (!validStoredData(parsed))
          return failure(
            "invalid",
            "Os dados guardados neste browser não são válidos. Não foram substituídos.",
          );
        data = parsed;
      }
      return action(data, adapter);
    } catch {
      return failure(
        "storage",
        "Não foi possível aceder aos dados neste browser. Verifica se o armazenamento está disponível e tenta novamente.",
      );
    }
  }
  return {
    listEntries: (filters) =>
      run("read", (data) => ({
        ok: true,
        data: filterEntries(data.entries, filters),
      })),
    getEntry: (id) =>
      run("read", (data) => {
        const entry = data.entries.find((e) => e.id === id);
        return entry
          ? { ok: true, data: entry }
          : failure("not-found", "Este registo já não está disponível.");
      }),
    createEntry: (input) =>
      run("save", (data, adapter) => {
        if (!validInput(input))
          return failure(
            "invalid",
            "Escolhe o humor e o stress e verifica os contextos.",
          );
        const entry: MoodEntry = {
          ...input,
          contextIds: [...input.contextIds],
          note: input.note.trim(),
          id: options.id?.() ?? crypto.randomUUID(),
          recordedAt: (options.now?.() ?? new Date()).toISOString(),
        };
        adapter.setItem(
          STORAGE_KEY,
          JSON.stringify({ ...data, entries: [...data.entries, entry] }),
        );
        return { ok: true, data: entry };
      }),
    deleteEntry: (id) =>
      run("delete", (data, adapter) => {
        if (!data.entries.some((e) => e.id === id))
          return failure("not-found", "Este registo já não está disponível.");
        adapter.setItem(
          STORAGE_KEY,
          JSON.stringify({
            ...data,
            entries: data.entries.filter((e) => e.id !== id),
          }),
        );
        return { ok: true, data: null };
      }),
    getContexts: async () => ({ ok: true, data: [...CONTEXTS] }),
    getPreferences: () =>
      run("read", (data) => ({ ok: true, data: data.preferences })),
    savePreferences: (preferences) =>
      run("preferences", (data, adapter) => {
        if (!validPreferences(preferences))
          return failure("invalid", "Escolhe três períodos diferentes.");
        adapter.setItem(STORAGE_KEY, JSON.stringify({ ...data, preferences }));
        return { ok: true, data: preferences };
      }),
  };
}
