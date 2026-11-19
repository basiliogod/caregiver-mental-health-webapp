"use client";
import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { HISTORY_FILTER_LABELS } from "@/lib/bem-estar/catalog";
import type { ContextId, HistoryFilters as Filters } from "../types";
export function HistoryFilters({
  open,
  onOpenChange,
  value,
  onApply, contexts,
}: {
  contexts: { id: ContextId; label: string }[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: Filters;
  onApply: (value: Filters) => void;
}) {
  const [draft, setDraft] = useState(value);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="sheet-panel">
        <SheetTitle>Filtrar histórico</SheetTitle>
        <SheetDescription>
          Escolhe os critérios para consultar os teus registos.
        </SheetDescription>
        <form
          className="page-stack"
          onSubmit={(e) => {
            e.preventDefault();
            onApply(draft);
            onOpenChange(false);
          }}
        >
          <div className="two-col">
            <label className="field">
              Desde
              <Input
                type="date"
                value={draft.range?.from ?? ""}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    range: {
                      from: e.target.value,
                      to: draft.range?.to ?? e.target.value,
                    },
                  })
                }
                max={draft.range?.to}
                required={!!draft.range}
              />
            </label>
            <label className="field">
              Até
              <Input
                type="date"
                value={draft.range?.to ?? ""}
                min={draft.range?.from}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    range: {
                      from: draft.range?.from ?? e.target.value,
                      to: e.target.value,
                    },
                  })
                }
                required={!!draft.range}
              />
            </label>
          </div>
          <label className="filter-check">
            <Checkbox
              checked={!!draft.lowMood}
              onCheckedChange={(v) => setDraft({ ...draft, lowMood: v })}
            />
            {HISTORY_FILTER_LABELS.lowMood}
          </label>
          <label className="filter-check">
            <Checkbox
              checked={!!draft.highStress}
              onCheckedChange={(v) => setDraft({ ...draft, highStress: v })}
            />
            {HISTORY_FILTER_LABELS.highStress}
          </label>
          <label className="field">
            Contexto
            <select
              value={draft.context ?? ""}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  context: e.target.value
                    ? (e.target.value as ContextId)
                    : undefined,
                })
              }
            >
              <option value="">Todos os contextos</option>
              {contexts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <div className="form-actions">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onApply({ order: value.order });
                onOpenChange(false);
              }}
            >
              Mostrar todos
            </Button>
            <Button type="submit">Aplicar filtros</Button>
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
