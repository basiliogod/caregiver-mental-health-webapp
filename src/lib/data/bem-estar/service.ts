import type { WellbeingRepository } from "./contracts";
import { createMockRepository, type StorageAdapter } from "./mock-repository";
import { makeFixtures } from "./fixtures";

function createService(): WellbeingRepository {
  let scenario: string | null = null;
  const failed = new Set<string>();
  const memory = new Map<string, string>();
  const temporary: StorageAdapter = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => {
      memory.set(key, value);
    },
  };
  const getScenario = () => {
    if (scenario === null)
      scenario =
        process.env.NODE_ENV === "development"
          ? (new URLSearchParams(window.location.search).get("scenario") ?? "")
          : "";
    return scenario;
  };
  return createMockRepository(
    () =>
      ["empty", "one"].includes(getScenario())
        ? temporary
        : window.localStorage,
    {
      seed: () =>
        getScenario() === "empty"
          ? []
          : getScenario() === "one"
            ? makeFixtures().filter((e) => e.id === "demo-2026-10-26")
            : makeFixtures(),
      before: async (operation) => {
        const current = getScenario();
        if (current === "loading")
          await new Promise((resolve) => setTimeout(resolve, 2000));
        if (current === `error-${operation}` && !failed.has(operation)) {
          failed.add(operation);
          throw new Error("Development scenario");
        }
      },
    },
  );
}
// Replace this adapter with an HTTP repository when the backend exists.
export const wellbeingService = createService();
