"use client";
import { Asset } from "@/components/layout/asset";
import type { ContextId, MoodScore, StressScore } from "../types";
import type { MOODS, STRESS, CONTEXTS } from "../content";
import { levelStyle } from "../colors";
export function MoodSelector({
  options,
  value,
  onChange,
  disabled,
}: {
  options: typeof MOODS;
  value: MoodScore | null;
  onChange: (value: MoodScore) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="selector-list">
      <legend className="sr-only">Como te sentes agora?</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="choice level-choice"
          style={levelStyle("mood", option.value)}
        >
          <input
            type="radio"
            name="mood"
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span className="mood-choice-icon">
            <span>
              <Asset name={option.asset} />
            </span>
          </span>
          <span className="choice-text">{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
export function StressSelector({
  options,
  value,
  onChange,
  disabled,
}: {
  options: typeof STRESS;
  value: StressScore | null;
  onChange: (value: StressScore) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="selector-list">
      <legend className="sr-only">Qual é o teu nível de stress?</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="choice level-choice"
          style={levelStyle("stress", option.value)}
        >
          <input
            type="radio"
            name="stress"
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span
            aria-hidden="true"
            className="stress-disc"
            style={{ background: "var(--level-background)" }}
          >
            {option.value}
          </span>
          <span className="choice-text">{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
export function ContextSelector({
  options,
  value,
  onChange,
  disabled,
}: {
  options: typeof CONTEXTS;
  value: readonly ContextId[];
  onChange: (value: ContextId[]) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="two-col">
      <legend className="sr-only">
        Contextos que contribuíram — seleção múltipla opcional
      </legend>
      {options.map((option) => (
        <label key={option.id} className="choice context-chip">
          <input
            type="checkbox"
            checked={value.includes(option.id)}
            onChange={(e) =>
              onChange(
                e.target.checked
                  ? [...value, option.id]
                  : value.filter((id) => id !== option.id),
              )
            }
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
