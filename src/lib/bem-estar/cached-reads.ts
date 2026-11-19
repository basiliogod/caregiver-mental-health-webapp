import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { MoodRepository } from "@/repositories/mood.repository";
import type { DateRange, PeriodPreferences } from "@/features/bem-estar/types";
import { DEFAULT_PREFERENCES } from "./catalog";
import { dbRange, parsePreferences } from "./domain";
import { cacheLifetimeSeconds, canCacheRange, preferencesCacheTag, recordsCacheTag, wellbeingCacheEnabled } from "./cache-policy";

// These reads accept only an ID already authorized by the caller. No request
// cookies, session decisions, filters or navigation objects enter the cache.
async function cachedPeriodRecords(cuidadorId: string, from: string, to: string) {
  "use cache";
  const seconds = cacheLifetimeSeconds();
  cacheLife({ stale: 0, revalidate: seconds - 1, expire: seconds });
  cacheTag(recordsCacheTag(cuidadorId));
  const range = dbRange({ from, to });
  return MoodRepository.findByDateRange(cuidadorId, range.from!, range.to!);
}

async function uncachedPreferences(cuidadorId: string): Promise<PeriodPreferences> {
  const row = await prisma.preferenciasBemEstar.findUnique({ where: { cuidadorId } });
  return row ? parsePreferences(row.periodos) : [...DEFAULT_PREFERENCES];
}

async function cachedPreferences(cuidadorId: string) {
  "use cache";
  const seconds = cacheLifetimeSeconds();
  cacheLife({ stale: 0, revalidate: seconds - 1, expire: seconds });
  cacheTag(preferencesCacheTag(cuidadorId));
  return uncachedPreferences(cuidadorId);
}

async function cachedExistence(cuidadorId: string) {
  "use cache";
  const seconds = cacheLifetimeSeconds();
  cacheLife({ stale: 0, revalidate: seconds - 1, expire: seconds });
  cacheTag(recordsCacheTag(cuidadorId));
  return (await prisma.registoHumor.count({ where: { cuidadorId } })) > 0;
}

export async function periodRecords(cuidadorId: string, range: DateRange) {
  if (canCacheRange(range)) return cachedPeriodRecords(cuidadorId, range.from, range.to);
  const limits = dbRange(range);
  return MoodRepository.findByDateRange(cuidadorId, limits.from!, limits.to!);
}

export async function caregiverPreferences(cuidadorId: string) {
  return wellbeingCacheEnabled() ? cachedPreferences(cuidadorId) : uncachedPreferences(cuidadorId);
}

export async function caregiverHasRecords(cuidadorId: string) {
  return wellbeingCacheEnabled() ? cachedExistence(cuidadorId)
    : (await prisma.registoHumor.count({ where: { cuidadorId } })) > 0;
}
