import { contextLabel } from "./content";
import type {
  ChartPoint,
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
export const number = (value: number | null) =>
  value === null
    ? "—"
    : value.toLocaleString("pt-PT", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
export function average(
  entries: readonly MoodEntry[],
  field: "mood" | "stress",
): number | null {
  return entries.length
    ? entries.reduce((sum, e) => sum + e[field], 0) / entries.length
    : null;
}
export function periodRange(selection: PeriodSelection): DateRange {
  const d = calendarDate(selection.anchor);
  if (selection.period === "week" || selection.period === "fortnight") {
    const start = addDays(selection.anchor, -((d.getUTCDay() + 6) % 7));
    return {
      from: selection.period === "week" ? start : addDays(start, -7),
      to: addDays(start, 6),
    };
  }
  const months =
    selection.period === "month"
      ? 1
      : selection.period === "two-months"
        ? 2
        : selection.period === "quarter"
          ? 3
          : 6;
  const to = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12));
  const from = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - months + 1, 1, 12),
  );
  return { from: dateKey(from), to: dateKey(to) };
}
export function shiftPeriod(
  selection: PeriodSelection,
  direction: number,
): PeriodSelection {
  if (selection.period === "week" || selection.period === "fortnight")
    return {
      ...selection,
      anchor: addDays(
        selection.anchor,
        direction * (selection.period === "week" ? 7 : 14),
      ),
    };
  const d = calendarDate(selection.anchor);
  d.setUTCDate(1);
  d.setUTCMonth(
    d.getUTCMonth() +
      direction *
        (selection.period === "month"
          ? 1
          : selection.period === "two-months"
            ? 2
            : selection.period === "quarter"
              ? 3
              : 6),
  );
  return { ...selection, anchor: dateKey(d) };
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
        (!filters.lowMood || e.mood <= 2) &&
        (!filters.highStress || e.stress >= 4) &&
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
function makePoint(
  entries: readonly MoodEntry[],
  range: DateRange,
  label: string,
): ChartPoint {
  const subset = entries.filter((e) => inRange(e, range));
  return {
    key: range.from,
    label,
    fullLabel: rangeLabel(range),
    range,
    count: subset.length,
    mood: average(subset, "mood"),
    stress: average(subset, "stress"),
  };
}
export function chartPoints(
  entries: readonly MoodEntry[],
  selection: PeriodSelection,
  patterns = false,
): ChartPoint[] {
  const range = periodRange(selection),
    points: ChartPoint[] = [];
  if (patterns && selection.period === "fortnight") {
    return Array.from({ length: 7 }, (_, i) => {
      const subset = entries.filter(
        (e) =>
          inRange(e, range) &&
          (calendarDate(dayKey(e.recordedAt)).getUTCDay() + 6) % 7 === i,
      );
      return {
        ...makePoint(
          subset,
          range,
          formatDate(addDays(range.from, i), { weekday: "short" }),
        ),
        key: String(i),
      };
    });
  }
  const unit =
    selection.period === "week" || selection.period === "fortnight"
      ? "day"
      : selection.period === "half-year" ||
          (patterns && selection.period === "quarter")
        ? "month"
        : "week";
  let cursor = range.from,
    index = 0;
  while (cursor <= range.to) {
    let end = cursor;
    if (unit === "week")
      end = addDays(cursor, 6 - ((calendarDate(cursor).getUTCDay() + 6) % 7));
    if (unit === "month") {
      const d = calendarDate(cursor);
      end = dateKey(
        new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12)),
      );
    }
    if (end > range.to) end = range.to;
    const label =
      unit === "day"
        ? selection.period === "week"
          ? formatDate(cursor, { weekday: "short" })
          : formatDate(cursor, { day: "numeric", month: "short" })
        : unit === "month"
          ? formatDate(cursor, { month: "short" })
          : `S${index + 1}`;
    points.push(makePoint(entries, { from: cursor, to: end }, label));
    cursor = addDays(end, 1);
    index++;
  }
  return points;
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
