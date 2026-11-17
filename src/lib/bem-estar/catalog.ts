import type { MoodScore, PeriodPreferences } from "@/features/bem-estar/types";
export const MOODS: readonly {
  value: MoodScore;
  label: string;
  asset: string;
}[] = [{
  value: 1,
  label: "Muito mal",
  asset: "imgMoodIconVerySad"
}, {
  value: 2,
  label: "Mal",
  asset: "imgMoodIconSad"
}, {
  value: 3,
  label: "Assim-assim",
  asset: "imgMoodIconNeutral"
}, {
  value: 4,
  label: "Bem",
  asset: "imgMoodIconGood"
}, {
  value: 5,
  label: "Muito bem",
  asset: "imgMoodIconVeryGood"
}];
export const STRESS = [{
  value: 1,
  label: "Muito baixo"
}, {
  value: 2,
  label: "Baixo"
}, {
  value: 3,
  label: "Moderado"
}, {
  value: 4,
  label: "Elevado"
}, {
  value: 5,
  label: "Muito elevado"
}] as const;
export const PERIODS = [{
  value: "week",
  label: "1 semana",
  short: "Semana",
  calendarUnit: "week",
  count: 1,
  rollingDays: 7,
  chartUnit: "day"
}, {
  value: "fortnight",
  label: "2 semanas",
  short: "2 semanas",
  calendarUnit: "week",
  count: 2,
  rollingDays: 14,
  chartUnit: "day"
}, {
  value: "month",
  label: "1 mês",
  short: "Mês",
  calendarUnit: "month",
  count: 1,
  rollingDays: 30,
  chartUnit: "week"
}, {
  value: "two-months",
  label: "2 meses",
  short: "2 meses",
  calendarUnit: "month",
  count: 2,
  rollingDays: 60,
  chartUnit: "week"
}, {
  value: "quarter",
  label: "3 meses",
  short: "3 meses",
  calendarUnit: "month",
  count: 3,
  rollingDays: 90,
  chartUnit: "week"
}, {
  value: "half-year",
  label: "6 meses",
  short: "6 meses",
  calendarUnit: "month",
  count: 6,
  rollingDays: 180,
  chartUnit: "month"
}] as const;
export const DEFAULT_PREFERENCES: PeriodPreferences = ["week", "month", "quarter"];
import { CONTEXTOS_HUMOR, NIVEIS_HUMOR } from "@/lib/humor";
export const CONTEXTS = CONTEXTOS_HUMOR;
export const LIMITS = {
  lowMood: 2,
  highStress: 4,
  positiveMood: 4
} as const;
export const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;
export const CATALOG = {
  weekdays: WEEKDAYS,
  moods: MOODS.map((m, i) => ({
    ...m,
    nivel: NIVEIS_HUMOR[i]
  })),
  stress: STRESS,
  contexts: CONTEXTS,
  periods: PERIODS,
  defaults: DEFAULT_PREFERENCES,
  limits: LIMITS
};
