import type { DateRange } from "@/features/bem-estar/types";

export const MAX_CACHED_RANGE_DAYS = 186;

export function wellbeingCacheEnabled() {
  return process.env.BEM_ESTAR_CACHE_ENABLED !== "false";
}

export function cacheLifetimeSeconds() {
  const testSeconds = Number(process.env.CQC_E2E_CACHE_TTL_SECONDS);
  return process.env.CQC_E2E === "1" && Number.isInteger(testSeconds) && testSeconds >= 2 && testSeconds <= 300
    ? testSeconds : 300;
}

export function canCacheRange(range?: DateRange) {
  if (!range || !wellbeingCacheEnabled()) return false;
  const days = (Date.parse(range.to) - Date.parse(range.from)) / 86_400_000 + 1;
  return Number.isInteger(days) && days >= 1 && days <= MAX_CACHED_RANGE_DAYS;
}

export const recordsCacheTag = (id: string) => `bem-estar:${id}:registos`;
export const preferencesCacheTag = (id: string) => `bem-estar:${id}:preferencias`;
