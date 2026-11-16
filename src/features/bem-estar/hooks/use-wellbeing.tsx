"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { wellbeingService } from "@/lib/data/bem-estar/service";
import type { WellbeingRepository } from "@/lib/data/bem-estar/contracts";
import { DEFAULT_PREFERENCES } from "../content";
import type {
  ContextId,
  DataError,
  MoodEntry,
  PeriodPreferences,
} from "../types";

type Actions = Pick<
  WellbeingRepository,
  "createEntry" | "deleteEntry" | "savePreferences"
>;
interface DataState {
  entries: MoodEntry[];
  contexts: { id: ContextId; label: string }[];
  preferences: PeriodPreferences;
  loading: boolean;
  error: DataError | null;
}
interface WellbeingContext extends DataState, Actions {
  refresh: () => Promise<void>;
}
const Context = createContext<WellbeingContext | null>(null);
export function WellbeingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DataState>({
    entries: [],
    contexts: [],
    preferences: [...DEFAULT_PREFERENCES],
    loading: true,
    error: null,
  });
  const revision = useRef(0);
  const inFlight = useRef<Promise<void> | null>(null);
  const refresh = useCallback(() => {
    if (inFlight.current) return inFlight.current;
    const startedAt = revision.current;
    inFlight.current = Promise.all([
      wellbeingService.listEntries(),
      wellbeingService.getPreferences(),
      wellbeingService.getContexts(),
    ])
      .then(([entries, preferences, contexts]) => {
        if (startedAt !== revision.current) return;
        setState((previous) => ({
          contexts: contexts.ok ? contexts.data : previous.contexts,
          entries: entries.ok ? entries.data : previous.entries,
          preferences: preferences.ok ? preferences.data : previous.preferences,
          loading: false,
          error: !entries.ok
            ? entries.error
            : !preferences.ok
              ? preferences.error
              : !contexts.ok
                ? contexts.error
                : null,
        }));
      })
      .finally(() => {
        inFlight.current = null;
      });
    return inFlight.current;
  }, []);
  const createEntry: Actions["createEntry"] = useCallback(async (input) => {
    const result = await wellbeingService.createEntry(input);
    if (result.ok) {
      revision.current++;
      setState((previous) => ({
        ...previous,
        entries: [result.data, ...previous.entries].sort((a, b) =>
          b.recordedAt.localeCompare(a.recordedAt),
        ),
      }));
    }
    return result;
  }, []);
  const deleteEntry: Actions["deleteEntry"] = useCallback(async (id) => {
    const result = await wellbeingService.deleteEntry(id);
    if (result.ok) {
      revision.current++;
      setState((previous) => ({
        ...previous,
        entries: previous.entries.filter((entry) => entry.id !== id),
      }));
    }
    return result;
  }, []);
  const savePreferences: Actions["savePreferences"] = useCallback(
    async (preferences) => {
      const result = await wellbeingService.savePreferences(preferences);
      if (result.ok) {
        revision.current++;
        setState((previous) => ({ ...previous, preferences: result.data }));
      }
      return result;
    },
    [],
  );
  useEffect(() => {
    void Promise.resolve().then(refresh);
    const update = () => {
      void refresh();
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, [refresh]);
  return (
    <Context
      value={{ ...state, refresh, createEntry, deleteEntry, savePreferences }}
    >
      {children}
    </Context>
  );
}
export function useWellbeing() {
  const value = useContext(Context);
  if (!value) throw new Error("WellbeingProvider is required");
  return value;
}
