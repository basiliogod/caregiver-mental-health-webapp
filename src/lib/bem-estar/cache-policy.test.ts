import { afterEach, describe, expect, it, vi } from "vitest";
import { cacheLifetimeSeconds, canCacheRange, wellbeingCacheEnabled } from "./cache-policy";

afterEach(() => vi.unstubAllEnvs());
describe("política de cache do Bem-estar", () => {
  it("limita intervalos incluindo anos bissextos sem depender do horário de verão", () => {
    vi.stubEnv("BEM_ESTAR_CACHE_ENABLED", "true");
    expect(canCacheRange()).toBe(false);
    expect(canCacheRange({ from: "2026-01-01", to: "2026-07-05" })).toBe(true);
    expect(canCacheRange({ from: "2026-01-01", to: "2026-07-06" })).toBe(false);
    expect(canCacheRange({ from: "2024-02-01", to: "2024-07-31" })).toBe(true);
    expect(canCacheRange({ from: "2026-10-25", to: "2026-10-25" })).toBe(true);
    expect(canCacheRange({ from: "2026-11-02", to: "2026-11-01" })).toBe(false);
    vi.stubEnv("BEM_ESTAR_CACHE_ENABLED", "false");
    expect(wellbeingCacheEnabled()).toBe(false);
    expect(canCacheRange({ from: "2026-11-18", to: "2026-11-18" })).toBe(false);
  });
  it("mantém cinco minutos em produção mesmo que exista uma configuração de teste", () => {
    vi.stubEnv("CQC_E2E", "0");
    vi.stubEnv("CQC_E2E_CACHE_TTL_SECONDS", "3");
    expect(cacheLifetimeSeconds()).toBe(300);
    vi.stubEnv("CQC_E2E", "1");
    expect(cacheLifetimeSeconds()).toBe(3);
    vi.stubEnv("CQC_E2E_CACHE_TTL_SECONDS", "0");
    expect(cacheLifetimeSeconds()).toBe(300);
  });
});
