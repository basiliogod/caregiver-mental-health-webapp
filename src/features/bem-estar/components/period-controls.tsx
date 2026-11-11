"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { DEFAULT_PREFERENCES, PERIODS } from "../content";
import { periodRange, rangeLabel, shiftPeriod } from "../selectors";
import type { Period, PeriodPreferences, PeriodSelection } from "../types";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
export function PeriodControls({
  selection,
  preferences,
  onChange,
  onCustomize,
}: {
  selection: PeriodSelection;
  preferences: PeriodPreferences;
  onChange: (value: PeriodSelection) => void;
  onCustomize: () => void;
}) {
  const choices = preferences.includes(selection.period)
    ? preferences
    : [selection.period, ...preferences.slice(1)];
  return (
    <div className="page-stack">
      <div className="row">
        <span className="text-sm">Períodos de análise</span>
        <Button variant="ghost" onClick={onCustomize}>
          <SlidersHorizontal className="ui-icon" aria-hidden="true" />
          Personalizar
        </Button>
      </div>
      <div className="period-tabs" role="group" aria-label="Período de análise">
        {choices.map((period) => (
          <button
            key={period}
            aria-pressed={selection.period === period}
            onClick={() => onChange({ ...selection, period })}
          >
            {PERIODS.find((p) => p.value === period)?.short}
          </button>
        ))}
      </div>
      <div className="row">
        <Button
          variant="outline"
          size="icon"
          aria-label="Período anterior"
          onClick={() => onChange(shiftPeriod(selection, -1))}
        >
          <ChevronLeft className="ui-icon" aria-hidden="true" />
        </Button>
        <div className="text-center">
          <p className="text-sm font-bold">
            {rangeLabel(periodRange(selection))}
          </p>
          <p className="caption">Dados ilustrativos</p>
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label="Período seguinte"
          onClick={() => onChange(shiftPeriod(selection, 1))}
        >
          <ChevronRight className="ui-icon" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
export function PeriodPreferencesSheet({
  open,
  onOpenChange,
  value,
  onSave,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  value: PeriodPreferences;
  onSave: (value: PeriodPreferences) => Promise<string | null>;
}) {
  const [draft, setDraft] = useState<PeriodPreferences>([...value]),
    [pending, setPending] = useState(false),
    [error, setError] = useState<string | null>(null),
    [restored, setRestored] = useState(false);
  const distinct = new Set(draft).size === 3;
  async function save() {
    setPending(true);
    const message = await onSave(draft);
    setPending(false);
    setError(message);
    if (!message) onOpenChange(false);
  }
  return (
    <Sheet
      open={open}
      onOpenChange={(v) => {
        if (!pending) onOpenChange(v);
      }}
    >
      <SheetContent side="bottom" className="sheet-panel">
        <SheetTitle>Personalizar períodos</SheetTitle>
        <SheetDescription>
          Escolhe três intervalos para consulta rápida.
        </SheetDescription>
        <form
          className="page-stack"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          {draft.map((period, index) => (
            <label key={index} className="field">
              Período {index + 1}
              <select
                disabled={pending}
                value={period}
                onChange={(e) => {
                  const next: PeriodPreferences = [...draft];
                  next[index] = e.target.value as Period;
                  setDraft(next);
                  setRestored(false);
                }}
              >
                {PERIODS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {!distinct && (
            <p className="notice error" role="alert">
              Escolhe três períodos diferentes.
            </p>
          )}
          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}
          {restored && (
            <p className="notice success" role="status">
              Predefinições prontas para guardar
            </p>
          )}
          <Button
            variant="ghost"
            type="button"
            disabled={pending}
            onClick={() => {
              setDraft(["fortnight", "two-months", "half-year"]);
              setRestored(false);
            }}
          >
            Experimentar um exemplo personalizado
          </Button>
          <Button
            variant="ghost"
            type="button"
            disabled={pending}
            onClick={() => {
              setDraft([...DEFAULT_PREFERENCES]);
              setRestored(true);
            }}
          >
            <RotateCcw className="ui-icon" aria-hidden="true" />
            Repor predefinições
          </Button>
          <div className="form-actions">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={!distinct || pending}>
              {pending ? "A guardar…" : "Guardar"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
