import "server-only";
import { cache } from "react";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getCuidador } from "@/lib/api-caregiver";
import { prisma } from "@/lib/prisma";
import { MoodRepository } from "@/repositories/mood.repository";
import { filterEntries, periodRange } from "@/features/bem-estar/selectors";
import { CATALOG, LIMITS } from "./catalog";
import { caregiverHasRecords, caregiverPreferences, periodRecords } from "./cached-reads";
import { canCacheRange } from "./cache-policy";
import { invalidateWellbeingCache } from "./cache-invalidation";
import { dbRange, evolutionRange, invalid, navigation, parseCreate, parseFilters, parsePreferences, presentEntry, resolveSelection, statistics, WellbeingError } from "./domain";
import type { Period, PeriodPreferences } from "@/features/bem-estar/types";
const caregiver = cache(async () => {
  const user = await getCuidador();
  if (!user) throw new WellbeingError(401, "unauthorized", "Inicia sessão com uma conta de cuidador para consultar o teu bem-estar.");
  return user.id;
});
// React cache is scoped to the current server render. Authenticate before
// calling these helpers; the caregiver ID keeps their arguments explicit.
const preferencesForCaregiver = cache(caregiverPreferences);
const hasRecordsForCaregiver = cache(caregiverHasRecords);
async function own(id: string, userId: string) {
  if (typeof id !== "string" || !id.trim()) invalid("Identificador de registo inválido.");
  const row = await MoodRepository.findById(id);
  if (!row) throw new WellbeingError(404, "not-found", "Registo emocional não encontrado.");
  if (row.cuidadorId !== userId) throw new WellbeingError(403, "forbidden", "Sem permissão para consultar este registo.");
  return row;
}
export async function createRecord(value: unknown) {
  const cuidadorId = await caregiver();
  const data = parseCreate(value);
  const registo = await MoodRepository.create({
    ...data,
    cuidadorId
  });
  invalidateWellbeingCache(cuidadorId, "records");
  revalidatePath("/bem-estar", "layout");
  return {
    message: "Registo guardado com sucesso.",
    registo,
    entry: registo,
    view: presentEntry(registo),
    sugerirMicropausa: data.nivelStress >= LIMITS.highStress || CATALOG.moods.find(m => m.nivel === data.nivel)!.value <= LIMITS.lowMood
  };
}
export async function listRecords(params: URLSearchParams) {
  const cuidadorId = await caregiver(),
    filters = parseFilters(params);
  // Bounded cached reads share the raw interval; apply the same filters and
  // localized search below. Unbounded/large/bypassed reads retain SQL filters.
  const rows = canCacheRange(filters.range) ? await periodRecords(cuidadorId, filters.range!) : await MoodRepository.findHistorico({
    cuidadorId,
    ...dbRange(filters.range),
    contexto: filters.context,
    ordem: filters.order,
    nivel: filters.mood,
    nivelStress: filters.stress,
    lowMood: filters.lowMood,
    highStress: filters.highStress
  });
  const views = rows.map(presentEntry);
  const matches = new Set(filterEntries(views, {
    ...filters,
    query: undefined
  }).map(e => e.id));
  const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const term = normalize(filters.query ?? "");
  const registos = rows.filter((row, index) => {
    if (!matches.has(row.id)) return false;
    if (!term) return true;
    const view = views[index];
    const longDate = new Intl.DateTimeFormat("pt-PT", {
      timeZone: "Europe/Lisbon",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(row.dataHora);
    return normalize([view.note, ...view.contextLabels, view.day, view.dateLabel, longDate].join(" ")).includes(term);
  }).sort((a, b) => (filters.order === "asc" ? 1 : -1) * (a.dataHora.getTime() - b.dataHora.getTime()) || a.id.localeCompare(b.id));
  return {
    registos,
    entries: registos
  };
}
export async function getRecord(id: string) {
  return own(id, await caregiver());
}
export async function latestRecord() {
  return MoodRepository.findLatestByCuidador(await caregiver());
}
export async function deleteRecord(id: string) {
  const userId = await caregiver();
  await own(id, userId);
  await prisma.registoHumor.deleteMany({
    where: {
      id,
      cuidadorId: userId
    }
  });
  invalidateWellbeingCache(userId, "records");
  revalidatePath("/bem-estar", "layout");
  return {
    message: "Registo eliminado com sucesso."
  };
}
export async function deleteAllRecords() {
  const userId = await caregiver();
  await MoodRepository.deleteAllByCuidador(userId);
  invalidateWellbeingCache(userId, "records");
  revalidatePath("/bem-estar", "layout");
  return {
    message: "Todo o histórico de registos emocionais foi eliminado."
  };
}
export async function getPreferences(): Promise<PeriodPreferences> {
  return preferencesForCaregiver(await caregiver());
}
export async function savePreferences(value: unknown) {
  const cuidadorId = await caregiver(),
    periodos = parsePreferences(value);
  await prisma.preferenciasBemEstar.upsert({
    where: {
      cuidadorId
    },
    create: {
      cuidadorId,
      periodos
    },
    update: {
      periodos
    }
  });
  invalidateWellbeingCache(cuidadorId, "preferences");
  revalidatePath("/bem-estar", "layout");
  return periodos;
}
export async function evolution(params: URLSearchParams) {
  const userId = await caregiver();
  const {
    periodo,
    selection,
    range
  } = evolutionRange(params);
  const rows = await periodRecords(userId, range);
  return {
    periodo,
    dataInicio: dbRange(range).from!.toISOString(),
    dataFim: dbRange(range).to!.toISOString(),
    ...statistics(rows.map(presentEntry), selection, range)
  };
}
export async function pageData(params: URLSearchParams, defaultPeriod: Period = "week") {
  const userId = await caregiver();
  const selection = resolveSelection(params, defaultPeriod),
    filters = parseFilters(params);
  if (!filters.range && params.get("scope") !== "all") filters.range = periodRange(selection);
  const p = new URLSearchParams(params);
  if (filters.range) {
    p.set("from", filters.range.from);
    p.set("to", filters.range.to);
  }
  const [rows, hasAny, preferences] = await Promise.all([
    listRecords(p), hasRecordsForCaregiver(userId), preferencesForCaregiver(userId),
  ]);
  const entries = rows.registos.map(presentEntry);
  return {
    entries,
    hasAny,
    filters,
    preferences,
    nav: navigation(selection, params),
    stats: statistics(entries, selection, filters.range ?? periodRange(selection)),
    range: filters.range ?? periodRange(selection)
  };
}
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    invalid("O corpo deve conter JSON válido.");
  }
}
export function publicError(error: unknown) {
  unstable_rethrow(error);
  if (error instanceof WellbeingError) return {
    status: error.status,
    error: error.message,
    code: error.code,
    ...(error.fields ? {
      fields: error.fields
    } : {})
  };
  if (error instanceof RangeError) return {
    status: 400,
    error: "Data inválida.",
    code: "invalid"
  };
  console.error("Erro no módulo de bem-estar:", error);
  return {
    status: 500,
    error: "Não foi possível concluir o pedido. Tenta novamente.",
    code: "internal"
  };
}
export async function api(work: () => Promise<unknown> | unknown, status = 200) {
  try {
    return Response.json(await work(), {
      status
    });
  } catch (error) {
    const {
      status: responseStatus,
      ...body
    } = publicError(error);
    return Response.json(body, {
      status: responseStatus
    });
  }
}
