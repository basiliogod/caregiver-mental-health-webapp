import type { CONTEXTS, ContextGroup } from "@/lib/bem-estar/catalog";
import type { ContextId, MoodScore, StressScore } from "./types";

export function suggestedContextGroup(
  mood: MoodScore | null,
  stress: StressScore | null,
): ContextGroup | null {
  if (mood === null || stress === null) return null;
  if (mood >= 4 && stress <= 2) return "positive";
  if (mood <= 2 && stress >= 4) return "difficulty";
  return null;
}

export function visibleContexts(
  options: typeof CONTEXTS,
  group: ReturnType<typeof suggestedContextGroup>,
  expanded: boolean,
  selected: readonly ContextId[],
) {
  return options.filter(option =>
    expanded || group === null || option.group === group || selected.includes(option.id),
  );
}
