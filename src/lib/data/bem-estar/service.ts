import { createHttpRepository } from "./http-repository";
import type { WellbeingRepository } from "./contracts";
import { createMockRepository, type StorageAdapter } from "./mock-repository";
import { makeFixtures } from "./fixtures";

function createMockService(): WellbeingRepository {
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
const mock = createMockService();
const http = createHttpRepository();

function repository(): WellbeingRepository {
  if (process.env.NODE_ENV === "development") {
    const scenario = new URLSearchParams(window.location.search).get(
      "scenario",
    );
    if (scenario === "live")
      window.sessionStorage.removeItem("cqc.wellbeing.scenario");
    else if (scenario)
      window.sessionStorage.setItem("cqc.wellbeing.scenario", scenario);
    if (window.sessionStorage.getItem("cqc.wellbeing.scenario")) return mock;
  }
  return http;
}

export const wellbeingService: WellbeingRepository = {
  listEntries: (filters) => repository().listEntries(filters),
  getEntry: (id) => repository().getEntry(id),
  createEntry: (input) => repository().createEntry(input),
  deleteEntry: (id) => repository().deleteEntry(id),
  getContexts: () => repository().getContexts(),
  getPreferences: () => repository().getPreferences(),
  savePreferences: (preferences) => repository().savePreferences(preferences),
};
