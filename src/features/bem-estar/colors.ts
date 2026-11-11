import type { CSSProperties } from "react";
import type { MoodScore, StressScore } from "./types";

// Figma 251:1731 / 251:2018. Only token references belong in components.
const LEVEL_COLORS = {
  1: {
    background: "var(--mood-1)",
    border: "var(--mood-border-1)",
    color: "var(--mood-foreground)",
  },
  2: {
    background: "var(--mood-2)",
    border: "var(--mood-border-2)",
    color: "var(--mood-foreground)",
  },
  3: {
    background: "var(--mood-3)",
    border: "var(--mood-border-3)",
    color: "var(--mood-foreground)",
  },
  4: {
    background: "var(--mood-4)",
    border: "var(--mood-border-4)",
    color: "var(--mood-foreground)",
  },
  5: {
    background: "var(--mood-5)",
    border: "var(--mood-border-5)",
    color: "var(--mood-foreground)",
  },
} as const;
export const moodColors = LEVEL_COLORS satisfies Record<
  MoodScore,
  { background: string; border: string; color: string }
>;
export const stressColors = {
  1: LEVEL_COLORS[5],
  2: LEVEL_COLORS[4],
  3: LEVEL_COLORS[3],
  4: LEVEL_COLORS[2],
  5: LEVEL_COLORS[1],
} satisfies Record<StressScore, (typeof LEVEL_COLORS)[MoodScore]>;
export function levelStyle(
  kind: "mood" | "stress",
  score: MoodScore,
): CSSProperties {
  const colors = kind === "mood" ? moodColors[score] : stressColors[score];
  return {
    "--level-background": colors.background,
    "--level-border": colors.border,
    "--level-foreground": colors.color,
  } as CSSProperties;
}
