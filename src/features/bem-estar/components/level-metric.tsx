import { MOODS, STRESS } from "@/lib/bem-estar/catalog";
import { Asset } from "@/components/layout/asset";
import { levelStyle } from "../colors";
import type { MoodScore } from "../types";

export function LevelMetric({
  kind,
  score,
  showMetric = false,
  size = "default",
}: {
  kind: "mood" | "stress";
  score: MoodScore;
  showMetric?: boolean;
  size?: "default" | "compact";
}) {
  const mood = kind === "mood" ? MOODS.find((level) => level.value === score) : undefined;
  const label = (mood ?? STRESS.find((level) => level.value === score))!.label;

  return (
    <span className="level-metric" data-size={size} style={levelStyle(kind, score)}>
      {showMetric && (
        <span className="level-metric-name">{kind === "mood" ? "Humor" : "Stress"}</span>
      )}
      <span className="level-metric-reading">
        <span className="level-metric-value">
          <strong>{score}</strong>
          <span className="level-metric-scale">/5</span>
        </span>
        {mood ? (
          <Asset name={mood.asset} className="level-metric-face" />
        ) : (
          <span className="level-metric-dot" aria-hidden="true" />
        )}
      </span>
      <span className="level-metric-label">{label}</span>
    </span>
  );
}
