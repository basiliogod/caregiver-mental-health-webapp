export type MoodScore = 1 | 2 | 3 | 4 | 5;
export type StressScore = MoodScore;
export type ContextId = import("@/generated/prisma/enums").ContextoHumor;
export interface MoodEntry {
  id: string;
  recordedAt: string;
  mood: MoodScore;
  stress: StressScore;
  contextIds: ContextId[];
  note: string;
}
export type CreateMoodEntryInput = Pick<
  MoodEntry,
  "mood" | "stress" | "contextIds" | "note"
>;
export type Period = typeof import("@/lib/bem-estar/catalog").PERIODS[number]["value"];
export interface PeriodSelection {
  period: Period;
  anchor: string;
}
export type PeriodPreferences = [Period, Period, Period];
export interface DateRange {
  from: string;
  to: string;
}
export interface HistoryFilters {
  query?: string;
  range?: DateRange;
  lowMood?: boolean;
  highStress?: boolean;
  context?: ContextId;
  order?: "asc" | "desc";
  mood?: MoodScore;
  stress?: StressScore;
}
export type DataError = {
  code: "storage" | "invalid" | "not-found";
  message: string;
};
export type Result<T> = { ok: true; data: T } | { ok: false; error: DataError };
export interface ChartPoint {
  key: string;
  label: string;
  fullLabel: string;
  mood: number | null;
  stress: number | null;
  count: number;
  range: DateRange;
}
export interface Highlight {
  field: "mood" | "stress";
  title: string;
  score: MoodScore;
  day: string;
  dayCount: number;
}

export interface EntryView extends MoodEntry {
  day: string;
  dateLabel: string;
  dateTimeLabel: string;
  monthLabel: string;
  moodLabel: string;
  moodAsset: string;
  stressLabel: string;
  contextLabels: string[];
}
