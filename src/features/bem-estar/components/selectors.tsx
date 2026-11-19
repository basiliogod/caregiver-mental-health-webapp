"use client";
import { Asset } from "@/components/layout/asset";
import type { ContextId, MoodScore, StressScore } from "../types";
import type { MOODS, STRESS, CONTEXTS } from "../content";
import { levelStyle } from "../colors";
import { OTHER_CONTEXTS, OTHER_CONTEXT_MAX_LENGTH, type ContextGroup, type OtherContextDescriptions, type OtherContextField } from "@/lib/bem-estar/catalog";
import { Textarea } from "@/components/ui/textarea";

const contextGroups: { id: ContextGroup; label: string }[] = [
  { id: "positive", label: "Contextos positivos" },
  { id: "difficulty", label: "Dificuldades" },
];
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
  otherDescriptions,
  onOtherDescriptionChange,
}: {
  options: typeof CONTEXTS;
  value: readonly ContextId[];
  onChange: (value: ContextId[]) => void;
  disabled?: boolean;
  otherDescriptions: OtherContextDescriptions;
  onOtherDescriptionChange: (field: OtherContextField, value: string) => void;
}) {
  const groups = contextGroups.map(group => ({
    ...group,
    items: options.filter(option => option.group === group.id),
  })).filter(group => group.items.length > 0);
  return (
    <div className="page-stack">
      {groups.map(group => {
        return (
          <fieldset key={group.id} disabled={disabled}>
            <legend className="mb-3 text-sm font-semibold">
              {group.label}
            </legend>
            <div className="two-col">
              {group.items.map((option) => (
                <label key={option.id} className="choice context-chip">
                  <input
                    type="checkbox"
                    aria-label={OTHER_CONTEXTS.find(other => other.id === option.id)?.choiceLabel ?? option.label}
                    checked={value.includes(option.id)}
                    onChange={(e) =>
                      onChange(
                        e.target.checked
                          ? [...value, option.id]
                          : value.filter((id) => id !== option.id),
                      )
                    }
                  />
                  {OTHER_CONTEXTS.some(other => other.id === option.id) ? "Outro" : option.label}
                </label>
              ))}
            </div>
            {OTHER_CONTEXTS.filter(other => other.group === group.id && value.includes(other.id)).map(other => (
              <div key={other.id} className="mt-3 page-stack">
                <label htmlFor={other.field} className="text-sm font-medium">{other.label} (opcional)</label>
                <Textarea
                  id={other.field}
                  value={otherDescriptions[other.field]}
                  onChange={event => onOtherDescriptionChange(other.field, event.target.value)}
                  maxLength={OTHER_CONTEXT_MAX_LENGTH}
                  placeholder="Descreve o que contribuiu…"
                  className="min-h-20 rounded-xl bg-background"
                />
              </div>
            ))}
          </fieldset>
        );
      })}
    </div>
  );
}
