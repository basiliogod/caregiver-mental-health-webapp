"use client";
import { useEffect, useState } from "react";
import { wellbeingService } from "@/lib/data/bem-estar/service";
import { useWellbeing } from "./use-wellbeing";
import type { HistoryFilters, MoodEntry, Result } from "../types";

// Queries the repository without replacing the provider's complete collection.
export function useEntries(filters: HistoryFilters, enabled = true) {
  const { entries, loading: hydrating, error: providerError } = useWellbeing();
  const key = JSON.stringify(filters);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    source: readonly MoodEntry[];
    data: Result<MoodEntry[]>;
  } | null>(null);
  useEffect(() => {
    if (!enabled || hydrating || providerError) return;
    let current = true;
    const requested: HistoryFilters = JSON.parse(key);
    void wellbeingService.listEntries(requested).then((data) => {
      if (current) setResult({ key, source: entries, data });
    });
    return () => {
      current = false;
    };
  }, [key, enabled, entries, hydrating, providerError, retry]);
  const fresh = result?.key === key && result.source === entries;
  return {
    entries: fresh && result.data.ok ? result.data.data : [],
    loading: !enabled || hydrating || (!providerError && !fresh),
    error:
      providerError ?? (fresh && !result.data.ok ? result.data.error : null),
    refresh: () => {
      setResult(null);
      setRetry((value) => value + 1);
    },
  };
}
