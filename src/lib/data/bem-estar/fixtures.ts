import type { MoodEntry, MoodScore } from "@/features/bem-estar/types";
export function makeFixtures(): MoodEntry[] {
  const entries: MoodEntry[] = [];
  for (let month = 5; month <= 10; month++) {
    for (let day = 1; day <= 25; day += 2) {
      const key = `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      entries.push({
        id: `demo-${key}`,
        recordedAt: `${key}T10:00:00Z`,
        mood: (((day + month) % 3) + 2) as MoodScore,
        stress: (((day + month + 1) % 4) + 1) as MoodScore,
        contextIds:
          day % 3 === 0 ? ["CANSACO", "FALTA_SONO"] : day % 3 === 1 ? ["ACUMULACAO_TAREFAS"] : [],
        note: "",
      });
    }
  }
  const days = [26, 27, 28, 29, 30],
    moods: MoodScore[] = [4, 3, 2, 4, 3],
    stress: MoodScore[] = [2, 3, 4, 2, 4];
  const times = ["09:10", "08:10", "20:15", "19:00", "10:30"];
  days.forEach((day, i) =>
    entries.push({
      id: `demo-2026-10-${day}`,
      recordedAt: `2026-10-${day}T${times[i]}:00Z`,
      mood: moods[i],
      stress: stress[i],
      contextIds:
        i === 1 || i === 4
          ? ["CANSACO", "ACUMULACAO_TAREFAS"]
          : i === 2
            ? ["CANSACO", "FALTA_SONO"]
            : [],
      note: "",
    }),
  );
  return entries;
}
