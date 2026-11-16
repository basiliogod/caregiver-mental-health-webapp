import type { ContextId, MoodScore, Period, PeriodPreferences } from "./types";
export const MOODS: readonly {
  value: MoodScore;
  label: string;
  asset: string;
}[] = [
  { value: 1, label: "Muito mal", asset: "imgMoodIconVerySad" },
  { value: 2, label: "Mal", asset: "imgMoodIconSad" },
  { value: 3, label: "Assim-assim", asset: "imgMoodIconNeutral" },
  { value: 4, label: "Bem", asset: "imgMoodIconGood" },
  { value: 5, label: "Muito bem", asset: "imgMoodIconVeryGood" },
];
export const STRESS = [
  { value: 1, label: "Muito baixo" },
  { value: 2, label: "Baixo" },
  { value: 3, label: "Moderado" },
  { value: 4, label: "Elevado" },
  { value: 5, label: "Muito elevado" },
] as const;
export const CONTEXTS: readonly { id: ContextId; label: string }[] = [
  { id: "fatigue", label: "Cansaço" },
  { id: "sleep", label: "Falta de sono" },
  { id: "tasks", label: "Acumulação de tarefas" },
  { id: "worry", label: "Preocupação" },
  { id: "support", label: "Falta de apoio" },
  { id: "time", label: "Falta de tempo" },
  { id: "health", label: "Saúde da pessoa cuidada" },
  { id: "overload", label: "Sobrecarga" },
  { id: "loneliness", label: "Solidão" },
  { id: "other", label: "Outro" },
];
export const PERIODS: readonly {
  value: Period;
  label: string;
  short: string;
}[] = [
  { value: "week", label: "1 semana", short: "Semana" },
  { value: "fortnight", label: "2 semanas", short: "2 semanas" },
  { value: "month", label: "1 mês", short: "Mês" },
  { value: "two-months", label: "2 meses", short: "2 meses" },
  { value: "quarter", label: "3 meses", short: "3 meses" },
  { value: "half-year", label: "6 meses", short: "6 meses" },
];
export const DEFAULT_PREFERENCES: PeriodPreferences = [
  "week",
  "month",
  "quarter",
];
export const INITIAL_SELECTION = {
  period: "week",
  anchor: "2026-10-26",
} as const;
export const NAVIGATION = [
  { href: "/inicio", label: "Início" },
  { href: "/lume", label: "Lume" },
  { href: "/bem-estar", label: "Bem-estar" },
  { href: "/recursos", label: "Recursos" },
  { href: "/lembretes", label: "Lembretes" },
] as const;
export const DISCLAIMER =
  "Estes valores representam como te sentiste, não uma avaliação clínica.";
export const contextLabel = (id: ContextId) =>
  CONTEXTS.find((c) => c.id === id)?.label ?? id;
