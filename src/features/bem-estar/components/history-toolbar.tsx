"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MonthSelector } from "./month-selector";
import { HistoryFilters } from "./history-filters";
import type { ContextId, HistoryFilters as Filters } from "../types";
export function HistoryToolbar({
  filters,
  anchor,
  contexts,
  query,
  monthNav
}: {
  filters: Filters;
  anchor: string;
  contexts: {
    id: ContextId;
    label: string;
  }[];
  query: string;
  monthNav: {
    label: string;
    previous: string;
    next: string;
  };
}) {
  const [draft, setDraft] = useState({
    source: filters.query ?? "",
    value: filters.query ?? ""
  }),
    [open, setOpen] = useState(false),
    [pending, startTransition] = useTransition();
  const router = useRouter();
  const text = draft.source === (filters.query ?? "") ? draft.value : filters.query ?? "";
  function update(next: Filters) {
    const params = new URLSearchParams();
    const current = new URLSearchParams(query);
    for (const key of ["period", "periodo", "anchor"]) {
      const value = current.get(key);
      if (value !== null) params.set(key, value);
    }
    if (next.query) params.set("q", next.query);
    if (next.context) params.set("context", next.context);
    if (next.mood) params.set("mood", String(next.mood));
    if (next.stress) params.set("stress", String(next.stress));
    if (next.lowMood) params.set("lowMood", "true");
    if (next.highStress) params.set("highStress", "true");
    if (next.order) params.set("order", next.order);
    if (next.range) {
      params.set("from", next.range.from);
      params.set("to", next.range.to);
    } else params.set("scope", "all");
    startTransition(() => router.replace(`/bem-estar/historico?${params}`, {
      scroll: false
    }));
  }
  useEffect(() => {
    if (text === (filters.query ?? "")) return;
    const timeout = setTimeout(() => update({
      ...filters,
      query: text
    }), 300);
    return () => clearTimeout(timeout);
    // URL updates are debounced; a new server snapshot remounts this toolbar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return <div className="page-stack" aria-busy={pending}>
    <label className="field">
      <span className="sr-only">Pesquisar por data, contexto ou nota</span>
      <Input value={text} onChange={e => setDraft({
        source: filters.query ?? "",
        value: e.target.value
      })} placeholder="Pesquisar por data, contexto ou nota…" className="h-12 rounded-xl bg-card" />
    </label>
    <div className="row flex-wrap">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => update({
          order: filters.order
        })}>Limpar</Button>
        <MonthSelector navigation={monthNav} value={anchor} active={!!filters.range} onChange={a => {
          const p = new URLSearchParams(query);
          for (const k of ["from", "to", "scope"]) p.delete(k);
          p.set("period", "month");
          p.set("anchor", a);
          startTransition(() => router.replace(`/bem-estar/historico?${p}`, {
            scroll: false
          }));
        }} />
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setOpen(true)}>Filtrar</Button>
        <Button variant="ghost" aria-label={filters.order === "asc" ? "Data: ordenar pelos mais recentes" : "Data: ordenar pelos mais antigos"} onClick={() => update({
          ...filters,
          order: filters.order === "asc" ? "desc" : "asc"
        })}>Data {filters.order === "asc" ? <ArrowUp aria-hidden="true" /> : <ArrowDown aria-hidden="true" />}</Button>
      </div>
    </div>
    <HistoryFilters key={`${open}-${query}`} open={open} onOpenChange={setOpen} value={filters} onApply={update} contexts={contexts} />
  </div>;
}
