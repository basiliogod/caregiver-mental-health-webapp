"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import type { CATALOG } from "@/lib/bem-estar/catalog";
import type { Period, PeriodPreferences } from "../types";
import {
  RotateCcw,
} from "lucide-react";
export function PeriodPreferencesSheet({
  open,
  onOpenChange,
  value,
  onSave, catalog,
}: {
  catalog: Pick<typeof CATALOG, "periods" | "defaults">;
  open: boolean;
  onOpenChange: (value: boolean) => void;
  value: PeriodPreferences;
  onSave: (value: PeriodPreferences) => Promise<string | null>;
}) {
  const [, startTransition] = useTransition();
  const [draft, setDraft] = useState<PeriodPreferences>([...value]),
    [pending, setPending] = useState(false),
    [error, setError] = useState<string | null>(null),
    [restored, setRestored] = useState(false);
  const distinct = new Set(draft).size === 3;
  async function save() {
    setPending(true);
    try {
    const message = await onSave(draft);
    setError(message);
    if (!message) onOpenChange(false);
    } catch { setError("Não foi possível contactar o servidor. Tenta novamente."); }
    finally { setPending(false); }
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
            startTransition(async () => { await save(); });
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
                {catalog.periods.map((option) => (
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
              setDraft([...catalog.defaults]);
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
