import { LIMITS, PERIODS } from "@/lib/bem-estar/catalog";
import { contextLabel } from "./content";
import type {
  DateRange,
  HistoryFilters,
  MoodEntry,
  PeriodSelection,
  Highlight,
} from "./types";

export function dayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Lisbon",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}
// Calendar arithmetic uses UTC noon; grouping uses Lisbon's local calendar date.
export const calendarDate = (key: string) => new Date(`${key}T12:00:00Z`);
export const dateKey = (d: Date) => d.toISOString().slice(0, 10);
export function isDateKey(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(calendarDate(value).getTime()) &&
    dateKey(calendarDate(value)) === value
  );
}
export function addDays(key: string, count: number) {
  const d = calendarDate(key);
  d.setUTCDate(d.getUTCDate() + count);
  return dateKey(d);
}
export function formatDate(
  iso: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
) {
  const date = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  // Explicit editorial abbreviations match Figma across CLDR/browser versions.
  if (options.weekday === "short" && !options.day && !options.month)
    return ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][
      calendarDate(dayKey(date.toISOString())).getUTCDay()
    ];
  if (options.month === "short") {
    const key = dayKey(date.toISOString()),
      months = [
        "jan.",
        "fev.",
        "mar.",
        "abr.",
        "mai.",
        "jun.",
        "jul.",
        "ago.",
        "set.",
        "out.",
        "nov.",
        "dez.",
      ];
    const prefix = options.weekday
      ? `${new Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", weekday: options.weekday }).format(date)}, `
      : "";
    const label = `${prefix}${options.day ? `${Number(key.slice(8))} ` : ""}${months[Number(key.slice(5, 7)) - 1]}${options.year ? ` de ${key.slice(0, 4)}` : ""}`;
    return options.hour
      ? `${label} · ${new Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", hour: options.hour, minute: options.minute }).format(date)}`
      : label;
  }
  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Europe/Lisbon",
    ...options,
  }).format(date);
}
export { number } from "./format-number";
export function average(
  entries: readonly MoodEntry[],
  field: "mood" | "stress",
): number | null {
  return entries.length
    ? entries.reduce((sum, e) => sum + e[field], 0) / entries.length
    : null;
}
export function periodRange(selection: PeriodSelection): DateRange {
  const date = calendarDate(selection.anchor);
  const config = PERIODS.find(p => p.value === selection.period)!;
  if (config.calendarUnit === "week") {
    const monday = addDays(selection.anchor, -((date.getUTCDay() + 6) % 7));
    return { from: addDays(monday, -(config.count - 1) * 7), to: addDays(monday, 6) };
  }
  return {
    from: dateKey(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - config.count + 1, 1, 12))),
    to: dateKey(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0, 12))),
  };
}
export function shiftPeriod(selection: PeriodSelection, direction: number): PeriodSelection {
  const config = PERIODS.find(p => p.value === selection.period)!;
  if (config.calendarUnit === "week") return { ...selection, anchor: addDays(selection.anchor, direction * config.count * 7) };
  const date = calendarDate(selection.anchor);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + direction * config.count);
  return { ...selection, anchor: dateKey(date) };
}
export function rangeLabel(range: DateRange) {
  return `${formatDate(range.from)} – ${formatDate(range.to, { day: "numeric", month: "short", year: "numeric" })}`;
}
export function inRange(entry: MoodEntry, range: DateRange) {
  const key = dayKey(entry.recordedAt);
  return key >= range.from && key <= range.to;
}
export function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
export function filterEntries(
  entries: readonly MoodEntry[],
  filters: HistoryFilters = {},
) {
  return entries
    .filter(
      (e) =>
        (!filters.range || inRange(e, filters.range)) &&
        (!filters.lowMood || e.mood <= LIMITS.lowMood) &&
        (!filters.highStress || e.stress >= LIMITS.highStress) &&
        (!filters.mood || e.mood === filters.mood) &&
        (!filters.stress || e.stress === filters.stress) &&
        (!filters.context || e.contextIds.includes(filters.context)) &&
        (!filters.query ||
          normalize(
            [
              dayKey(e.recordedAt),
              formatDate(e.recordedAt, {
                day: "numeric",
                month: "long",
                year: "numeric",
              }),
              formatDate(e.recordedAt),
              ...e.contextIds.map(contextLabel),
            ].join(" "),
          ).includes(normalize(filters.query))),
    )
    .sort(
      (a, b) =>
        (filters.order === "asc" ? 1 : -1) *
        a.recordedAt.localeCompare(b.recordedAt),
    );
}
export function contextCounts(entries: readonly MoodEntry[]) {
  const counts = new Map<string, number>();
  entries.forEach((e) =>
    e.contextIds.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1)),
  );
  return [...counts]
    .map(([id, count]) => ({
      id,
      label: contextLabel(id as MoodEntry["contextIds"][number]),
      count,
    }))
    .sort((a, b) => b.count - a.count);
}
export function highlights(entries: readonly MoodEntry[]): Highlight[] {
  if (!entries.length) return [];
  return (
    [
      { field: "mood", title: "Humor mais positivo" },
      { field: "stress", title: "Maior stress" },
    ] as const
  ).map(({ field, title }) => {
    const score = entries.reduce(
      (best, entry) => (entry[field] > best ? entry[field] : best),
      entries[0][field],
    );
    const days = [
      ...new Set(
        entries
          .filter((entry) => entry[field] === score)
          .map((entry) => dayKey(entry.recordedAt)),
      ),
    ]
      .sort()
      .reverse();
    return { field, title, score, day: days[0], dayCount: days.length };
  });
}
