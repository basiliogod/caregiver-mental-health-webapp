import "server-only";
import { revalidateTag } from "next/cache";
import { preferencesCacheTag, recordsCacheTag } from "./cache-policy";

export function invalidateWellbeingCache(cuidadorId: string, scope: "records" | "preferences" | "all") {
  // Also expire entries when the feature is disabled, so writes made during a
  // bypass cannot leave stale results behind when caching is enabled again.
  if (scope !== "preferences") revalidateTag(recordsCacheTag(cuidadorId), { expire: 0 });
  if (scope !== "records") revalidateTag(preferencesCacheTag(cuidadorId), { expire: 0 });
}
