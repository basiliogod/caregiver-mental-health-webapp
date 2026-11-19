import { ContextoHumor } from "@/generated/prisma/enums";
import type { RegistoHumor } from "@/generated/prisma/client";
import type { DateRange, EntryView, HistoryFilters, MoodScore, Period, PeriodPreferences, PeriodSelection } from "@/features/bem-estar/types";
import { addDays, average, calendarDate, contextCounts, dayKey, filterEntries, formatDate, highlights, isDateKey, periodRange, rangeLabel, shiftPeriod } from "@/features/bem-estar/selectors";
import { CATALOG, CONTEXTS, DEFAULT_PREFERENCES, LIMITS, MOODS, PERIODS, STRESS, OTHER_CONTEXTS, OTHER_CONTEXT_MAX_LENGTH, type OtherContextField } from "./catalog";
import { NIVEIS_HUMOR, pontuacaoHumor } from "@/lib/humor";
import { fimDiaLisboa, inicioDiaLisboa } from "@/lib/datas";
export class WellbeingError extends Error {
  constructor(public status: number, public code: string, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}
export function invalid(message: string, field?: string): never {
  throw new WellbeingError(400, "invalid", message, field ? {
    [field]: message
  } : undefined);
}
export function parseCreate(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid("O corpo deve ser um objeto JSON.");
  const body = value as Record<string, unknown>;
  const {
    nivel,
    nivelStress,
    notasOpcionais,
    dataHora
  } = body;
  const tagsContexto = body.tagsContexto === undefined ? [] : body.tagsContexto;
  if (typeof nivel !== "string" || !NIVEIS_HUMOR.includes(nivel as typeof NIVEIS_HUMOR[number])) invalid("O nível de humor deve ser um dos valores de NivelHumor.", "nivel");
  if (typeof nivelStress !== "number" || !Number.isInteger(nivelStress) || nivelStress < 1 || nivelStress > 5) invalid("O nível de stress deve ser um valor inteiro entre 1 e 5.", "nivelStress");
  if (!Array.isArray(tagsContexto) || tagsContexto.some(c => typeof c !== "string" || !Object.values(ContextoHumor).includes(c as ContextoHumor)) || new Set(tagsContexto).size !== tagsContexto.length) invalid("Contextos inválidos ou repetidos.", "tagsContexto");
  const contexts = tagsContexto as ContextoHumor[];
  if (notasOpcionais != null && typeof notasOpcionais !== "string") invalid("A nota deve ser texto.", "notasOpcionais");
  function otherDescription(field: OtherContextField, id: ContextoHumor) {
    const raw = body[field];
    if (raw == null) return null;
    if (typeof raw !== "string") invalid("A descrição do contexto deve ser texto.", field);
    const text = raw.trim();
    if (text.length > OTHER_CONTEXT_MAX_LENGTH) invalid(`A descrição deve ter até ${OTHER_CONTEXT_MAX_LENGTH} caracteres.`, field);
    if (text && !contexts.includes(id)) invalid("Seleciona Outro no grupo correspondente para indicar a descrição.", field);
    return text || null;
  }
  if (dataHora !== undefined) {
    if (typeof dataHora !== "string" || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(dataHora) || !isDateKey(dataHora.slice(0, 10)) || !Number.isFinite(Date.parse(dataHora))) invalid("Indica uma data ISO válida com fuso horário.", "dataHora");
  }
  return {
    nivel: nivel as typeof NIVEIS_HUMOR[number],
    nivelStress,
    tagsContexto: contexts,
    notasOpcionais: typeof notasOpcionais === "string" ? notasOpcionais.trim() || null : null,
    outroContextoPositivo: otherDescription("outroContextoPositivo", "OUTRO_POSITIVO"),
    outroContextoNegativo: otherDescription("outroContextoNegativo", "OUTRO"),
    ...(dataHora !== undefined ? {
      dataHora: new Date(dataHora as string)
    } : {})
  };
}
export function parsePreferences(value: unknown): PeriodPreferences {
  if (!Array.isArray(value) || value.length !== 3 || new Set(value).size !== 3 || !value.every(p => PERIODS.some(option => option.value === p))) invalid("Escolhe três períodos diferentes do catálogo.", "periodos");
  return value as PeriodPreferences;
}
const LEGACY_CONTEXTS: Record<string, ContextoHumor> = {
  fatigue: "CANSACO",
  sleep: "FALTA_SONO",
  tasks: "ACUMULACAO_TAREFAS",
  worry: "PREOCUPACAO",
  support: "FALTA_APOIO",
  time: "FALTA_TEMPO",
  health: "SAUDE_PESSOA_CUIDADA",
  overload: "SOBRECARGA",
  loneliness: "SOLIDAO",
  other: "OUTRO"
};
export function parseFilters(params: URLSearchParams): HistoryFilters {
  const result: HistoryFilters = {};
  const from = params.get("from"),
    to = params.get("to");
  if (from || to) {
    if (!from || !to || !isDateKey(from) || !isDateKey(to) || from > to) invalid("Intervalo de datas inválido.");
    result.range = {
      from,
      to
    };
  }
  for (const [field, aliases] of [["mood", ["nivel", "mood"]], ["stress", ["nivelStress", "stress"]]] as const) {
    const raw = aliases.map(a => params.get(a)).find(v => v !== null);
    if (raw !== undefined && raw !== null) {
      const n = Number(raw);
      if (!/^[1-5]$/.test(raw) || !Number.isInteger(n)) invalid("Filtros inválidos.", field);
      result[field] = n as MoodScore;
    }
  }
  const contexto = params.get("contexto") ?? params.get("context");
  if (contexto) {
    const canonical = LEGACY_CONTEXTS[contexto] ?? contexto;
    if (!CONTEXTS.some(c => c.id === canonical)) invalid("Contexto inválido.", "contexto");
    result.context = canonical as ContextoHumor;
  }
  const order = params.get("ordem") ?? params.get("order") ?? "desc";
  if (!["asc", "desc"].includes(order)) invalid("Ordenação inválida.");
  result.order = order as "asc" | "desc";
  result.query = params.get("search") ?? params.get("query") ?? params.get("q") ?? "";
  const filtro = params.get("filtro") ?? "todos";
  if (!["todos", "humor_baixo", "stress_elevado", "este_mes"].includes(filtro)) invalid("Filtro inválido.");
  for (const key of ["lowMood", "highStress"] as const) {
    const v = params.get(key);
    if (v !== null && !["true", "false"].includes(v)) invalid("Filtro inválido.", key);
    result[key] = v === "true";
  }
  result.lowMood ||= filtro === "humor_baixo";
  result.highStress ||= filtro === "stress_elevado";
  if (filtro === "este_mes" && !result.range) result.range = periodRange({
    period: "month",
    anchor: dayKey(new Date().toISOString())
  });
  return result;
}
export function resolveSelection(params: URLSearchParams, defaultPeriod: Period = "week") {
  if (params.has("period") && params.has("periodo") && params.get("period") !== params.get("periodo")) invalid("Períodos contraditórios.", "periodo");
  const period = params.get("period") ?? params.get("periodo") ?? defaultPeriod;
  if (!PERIODS.some(p => p.value === period)) invalid("Período inválido.", "periodo");
  const anchor = params.get("anchor") ?? params.get("from") ?? dayKey(new Date().toISOString());
  if (!isDateKey(anchor)) invalid("Data inválida.", "anchor");
  return {
    period: period as Period,
    anchor
  };
}
export function evolutionRange(params: URLSearchParams) {
  const periodo = params.get("periodo") ?? params.get("period") ?? "week";
  if (periodo === "custom") {
    const range = parseFilters(params).range;
    if (!range) invalid("Intervalo incompleto.");
    return {
      periodo,
      range,
      selection: {
        period: "month",
        anchor: range.from
      } as PeriodSelection
    };
  }
  const selection = resolveSelection(params);
  const today = dayKey(new Date().toISOString());
  const range = params.has("anchor") ? periodRange(selection) : {
    from: addDays(today, 1 - PERIODS.find(p => p.value === selection.period)!.rollingDays),
    to: today
  };
  return {
    periodo,
    range,
    selection
  };
}
export function presentEntry(r: RegistoHumor): EntryView {
  const mood = pontuacaoHumor(r.nivel) as MoodScore;
  return {
    id: r.id,
    recordedAt: r.dataHora.toISOString(),
    day: dayKey(r.dataHora.toISOString()),
    mood,
    stress: r.nivelStress as MoodScore,
    contextIds: r.tagsContexto,
    note: r.notasOpcionais ?? "",
    dateLabel: formatDate(r.dataHora.toISOString()),
    dateTimeLabel: formatDate(r.dataHora.toISOString(), {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    }),
    monthLabel: formatDate(r.dataHora.toISOString(), {
      month: "long",
      year: "numeric"
    }),
    moodLabel: MOODS[mood - 1].label,
    moodAsset: MOODS[mood - 1].asset,
    stressLabel: STRESS[r.nivelStress - 1].label,
    contextLabels: r.tagsContexto.map(id => {
      const other = OTHER_CONTEXTS.find(option => option.id === id);
      const description = other ? r[other.field] : null;
      return description ? `${other!.choiceLabel}: ${description}` : CONTEXTS.find(c => c.id === id)!.label;
    })
  };
}
export function statistics(entries: EntryView[], selection: PeriodSelection, range = periodRange(selection)) {
  const subset = filterEntries(entries, {
    range,
    order: "asc"
  }) as EntryView[];
  function point(from: string, to: string, label: string) {
    const registos = subset.filter(e => e.day >= from && e.day <= to);
    return {
      key: from,
      label,
      fullLabel: rangeLabel({
        from,
        to
      }),
      range: {
        from,
        to
      },
      mood: average(registos, "mood"),
      stress: average(registos, "stress"),
      count: registos.length,
      entries: registos,
      href: from === to ? `/bem-estar/evolucao/dia/${from}` : `/bem-estar/historico?from=${from}&to=${to}`
    };
  }
  const unit = PERIODS.find(p => p.value === selection.period)!.chartUnit;
  const points = [];
  let cursor = range.from;
  while (cursor <= range.to) {
    let end = unit === "day" ? cursor : unit === "week" ? addDays(cursor, 6 - (calendarDate(cursor).getUTCDay() + 6) % 7) : new Date(Date.UTC(calendarDate(cursor).getUTCFullYear(), calendarDate(cursor).getUTCMonth() + 1, 0, 12)).toISOString().slice(0, 10);
    if (end > range.to) end = range.to;
    points.push(point(cursor, end, unit === "day" ? formatDate(cursor, selection.period === "week" ? {
      weekday: "short"
    } : {
      day: "numeric",
      month: "short"
    }) : unit === "month" ? formatDate(cursor, {
      month: "short"
    }) : `S${points.length + 1}`));
    cursor = addDays(end, 1);
  }
  const weekdays = Array.from({
    length: 7
  }, (_, i) => {
    const rows = subset.filter(e => (calendarDate(e.day).getUTCDay() + 6) % 7 === i);
    return {
      key: String(i),
      label: CATALOG.weekdays[i],
      mood: average(rows, "mood"),
      stress: average(rows, "stress"),
      count: rows.length
    };
  });
  const days = [...new Set(subset.map(e => e.day))].map(day => point(day, day, day));
  const serieGrafico = days.map(p => ({
    data: p.key,
    humor: p.mood!,
    nivelStress: p.stress!,
    totalRegistosDia: p.count
  }));
  return {
    totalRegistos: subset.length,
    humorMedio: average(subset, "mood"),
    stressMedio: average(subset, "stress"),
    picosStress: subset.filter(e => e.stress >= LIMITS.highStress).length,
    serieGrafico,
    diasCriticos: serieGrafico.filter(d => d.nivelStress >= LIMITS.highStress || d.humor <= LIMITS.lowMood),
    diasPositivos: serieGrafico.filter(d => d.humor >= LIMITS.positiveMood),
    contextosMaisRegistados: contextCounts(subset).map(c => ({
      ...c,
      contexto: c.id
    })),
    pontosGrafico: points,
    destaques: highlights(subset),
    padroesPorDiaSemana: weekdays,
    diasStressElevado: new Set(subset.filter(e => e.stress >= LIMITS.highStress).map(e => e.day)).size,
    diasHumorBaixo: new Set(subset.filter(e => e.mood <= LIMITS.lowMood).map(e => e.day)).size,
    registosCansaco: subset.filter(e => e.contextIds.includes("CANSACO")).length,
    stressComCansaco: subset.filter(e => e.stress >= LIMITS.highStress && e.contextIds.includes("CANSACO")).length
  };
}
export function navigation(selection: PeriodSelection, params: URLSearchParams) {
  function query(next: PeriodSelection) {
    const p = new URLSearchParams(params);
    for (const key of ["from", "to", "scope", "periodo", "deleted"]) p.delete(key);
    p.set("period", next.period);
    p.set("anchor", next.anchor);
    return p.toString();
  }
  const current = new URLSearchParams(query(selection));
  if (params.has("from") && params.has("to")) {
    current.set("from", params.get("from")!);
    current.set("to", params.get("to")!);
  }
  return {
    selection,
    query: current.toString(),
    label: params.has("from") && params.has("to") ? rangeLabel({
      from: params.get("from")!,
      to: params.get("to")!
    }) : rangeLabel(periodRange(selection)),
    previous: query(shiftPeriod(selection, -1)),
    next: query(shiftPeriod(selection, 1)),
    choices: PERIODS.map(p => ({
      ...p,
      query: query({
        ...selection,
        period: p.value
      })
    })),
    defaults: [...DEFAULT_PREFERENCES] as PeriodPreferences,
    catalog: {
      periods: CATALOG.periods,
      defaults: CATALOG.defaults
    }
  };
}
export function dbRange(range?: DateRange) {
  return range ? {
    from: inicioDiaLisboa(range.from),
    to: fimDiaLisboa(range.to)
  } : {};
}
