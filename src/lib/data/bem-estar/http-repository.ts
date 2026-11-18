import type {
  ContextId,
  MoodEntry,
  MoodScore,
  PeriodPreferences,
  Result,
} from "@/features/bem-estar/types";
import { DEFAULT_PREFERENCES, PERIODS } from "@/features/bem-estar/content";
import { NIVEIS_HUMOR, pontuacaoHumor } from "@/lib/humor";
import { filterEntries } from "@/features/bem-estar/selectors";
import type { ContextoHumor, NivelHumor } from "@/generated/prisma/enums";
import { loginUrl } from "@/lib/auth-routes";
import type { WellbeingRepository } from "./contracts";

const CONTEXT_MAP: Record<ContextId, ContextoHumor> = {
  fatigue: "CANSACO",
  sleep: "FALTA_SONO",
  tasks: "ACUMULACAO_TAREFAS",
  worry: "PREOCUPACAO",
  support: "FALTA_APOIO",
  time: "FALTA_TEMPO",
  health: "SAUDE_PESSOA_CUIDADA",
  overload: "SOBRECARGA",
  loneliness: "SOLIDAO",
  other: "OUTRO",
};

interface RegistoDto {
  id: string;
  dataHora: string;
  nivel: NivelHumor;
  nivelStress: MoodScore;
  tagsContexto: ContextoHumor[];
  notasOpcionais: string | null;
}

function contextId(id: ContextoHumor): ContextId {
  const match = (Object.keys(CONTEXT_MAP) as ContextId[]).find(
    (key) => CONTEXT_MAP[key] === id,
  );
  if (!match) throw new Error("O servidor devolveu um contexto desconhecido.");
  return match;
}

function entry(registo: RegistoDto): MoodEntry {
  return {
    id: registo.id,
    recordedAt: registo.dataHora,
    mood: pontuacaoHumor(registo.nivel) as MoodScore,
    stress: registo.nivelStress,
    contextIds: registo.tagsContexto.map(contextId),
    note: registo.notasOpcionais ?? "",
  };
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    cache: "no-store",
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  if (response.status === 401) {
    // Sessão expirada: navegação completa para o login, com regresso a esta página.
    window.location.assign(
      loginUrl(window.location.pathname + window.location.search),
    );
    throw new Error("A tua sessão terminou. Inicia sessão novamente.");
  }
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error ?? "Não foi possível concluir o pedido.");
  return data as T;
}

async function result<T>(work: () => Promise<T> | T): Promise<Result<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    return {
      ok: false,
      error: {
        code: "storage",
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível aceder aos dados.",
      },
    };
  }
}

function validPreferences(value: unknown): value is PeriodPreferences {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    new Set(value).size === 3 &&
    value.every((p) => PERIODS.some((period) => period.value === p))
  );
}

const PREFERENCES_KEY = "cqc.wellbeing.preferences.v1";

export function createHttpRepository(): WellbeingRepository {
  return {
    listEntries: (filters = {}) =>
      result(async () => {
        const params = new URLSearchParams();
        if (filters.range) {
          params.set("from", filters.range.from);
          params.set("to", filters.range.to);
        }
        if (filters.context)
          params.set("contexto", CONTEXT_MAP[filters.context]);
        if (filters.order) params.set("ordem", filters.order);
        if (filters.mood) params.set("nivel", String(filters.mood));
        if (filters.stress) params.set("nivelStress", String(filters.stress));
        if (filters.lowMood) params.set("lowMood", "true");
        if (filters.highStress) params.set("highStress", "true");
        const data = await request<{ registos: RegistoDto[] }>(
          `/api/humor?${params}`,
        );
        return filterEntries(data.registos.map(entry), filters);
      }),
    getEntry: (id) =>
      result(async () =>
        entry(
          (
            await request<{ registo: RegistoDto }>(
              `/api/humor/${encodeURIComponent(id)}`,
            )
          ).registo,
        ),
      ),
    createEntry: (input) =>
      result(async () => {
        const data = await request<{ registo: RegistoDto }>("/api/humor", {
          method: "POST",
          body: JSON.stringify({
            nivel: NIVEIS_HUMOR[input.mood - 1],
            nivelStress: input.stress,
            tagsContexto: input.contextIds.map((id) => CONTEXT_MAP[id]),
            notasOpcionais: input.note || null,
          }),
        });
        return entry(data.registo);
      }),
    deleteEntry: (id) =>
      result(async () => {
        await request(`/api/humor/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        return null;
      }),
    getContexts: () =>
      result(async () => {
        const data = await request<{
          contextos: { id: ContextoHumor; label: string }[];
        }>("/api/humor/contextos");
        return data.contextos.map((contexto) => ({
          id: contextId(contexto.id),
          label: contexto.label,
        }));
      }),
    getPreferences: () =>
      result(() => {
        const raw = window.localStorage.getItem(PREFERENCES_KEY);
        const legacy = window.localStorage.getItem("cqc.wellbeing.v1");
        const value: unknown = raw
          ? JSON.parse(raw)
          : legacy
            ? JSON.parse(legacy).preferences
            : DEFAULT_PREFERENCES;
        return validPreferences(value) ? value : [...DEFAULT_PREFERENCES];
      }),
    savePreferences: (preferences) =>
      result(() => {
        if (!validPreferences(preferences))
          throw new Error("Preferências inválidas.");
        window.localStorage.setItem(
          PREFERENCES_KEY,
          JSON.stringify(preferences),
        );
        return [...preferences] as PeriodPreferences;
      }),
  };
}
