"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ActionLink,
  DataState,
  PageHeader,
} from "@/components/data-display/primitives";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CONTEXTS, contextLabel } from "../content";
import { useWellbeing } from "../hooks/use-wellbeing";
import { usePeriod } from "../hooks/use-period";
import { useEntries } from "../hooks/use-entries";
import { MonthSelector } from "./month-selector";
import { formatDate, periodRange, rangeLabel, isDateKey } from "../selectors";
import type { HistoryFilters as Filters } from "../types";
import { MoodEntryCard } from "./mood-entry";
import { HistoryFilters } from "./history-filters";
import { DataBoundary } from "./data-boundary";
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";
import type { MoodScore } from "../types";
export function History() {
  const { entries } = useWellbeing(),
    search = useSearchParams(),
    router = useRouter(),
    pathname = usePathname();
  const { selection, query, setSelection, ready } = usePeriod("month");
  const context = CONTEXTS.find((c) => c.id === search.get("context"))?.id;
  const filters: Filters = {
    query: search.get("q") ?? "",
    lowMood: search.get("lowMood") === "true",
    highStress: search.get("highStress") === "true",
    context,
    order: search.get("order") === "asc" ? "asc" : "desc",
  };
  const mood = Number(search.get("mood")),
    stress = Number(search.get("stress"));
  if (Number.isInteger(mood) && mood >= 1 && mood <= 5)
    filters.mood = mood as MoodScore;
  if (Number.isInteger(stress) && stress >= 1 && stress <= 5)
    filters.stress = stress as MoodScore;
  const from = search.get("from"),
    to = search.get("to");
  if (from && to && isDateKey(from) && isDateKey(to) && from <= to)
    filters.range = { from, to };
  else if (search.get("scope") !== "all")
    filters.range = periodRange(selection);
  const [open, setOpen] = useState(false);
  const [queryText, setQueryText] = useState(filters.query ?? "");
  useEffect(() => {
    const sync = () =>
      setQueryText(new URLSearchParams(window.location.search).get("q") ?? "");
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const result = useEntries(filters, ready);
  const filtered = result.entries;
  const active = !!(
    filters.query ||
    filters.context ||
    filters.highStress ||
    filters.lowMood ||
    filters.mood ||
    filters.stress ||
    filters.range
  );
  function update(next: Filters) {
    setQueryText(next.query ?? "");
    const params = new URLSearchParams(search);
    [
      "q",
      "context",
      "highStress",
      "lowMood",
      "order",
      "from",
      "to",
      "mood",
      "stress",
    ].forEach((key) => params.delete(key));
    if (next.query) params.set("q", next.query);
    if (next.context) params.set("context", next.context);
    if (next.highStress) params.set("highStress", "true");
    if (next.lowMood) params.set("lowMood", "true");
    if (next.mood) params.set("mood", String(next.mood));
    if (next.stress) params.set("stress", String(next.stress));
    if (next.order === "asc") params.set("order", "asc");
    if (next.range) {
      params.delete("scope");
      const currentRange = periodRange(selection);
      if (
        next.range.from === currentRange.from &&
        next.range.to === currentRange.to
      ) {
        params.set("period", selection.period);
        params.set("anchor", selection.anchor);
      } else {
        params.delete("period");
        params.delete("anchor");
        params.set("from", next.range.from);
        params.set("to", next.range.to);
      }
    } else {
      params.delete("period");
      params.delete("anchor");
      params.set("scope", "all");
    }
    router.replace(`${pathname}?${params}`, { scroll: false });
  }
  const groups = Map.groupBy(filtered, (e) =>
    formatDate(e.recordedAt, { month: "long", year: "numeric" }),
  );
  return (
    <DataBoundary>
      <div className="page-stack history-page">
        <PageHeader
          title={
            entries.length ? "Registos emocionais" : "Ainda não há registos"
          }
          description={
            entries.length
              ? "Consulta e gere as tuas entradas anteriores."
              : "Quando guardares um registo, aparecerá aqui."
          }
        />
        <>
          <label className="field">
            <span className="sr-only">Pesquisar por data ou contexto</span>
            <Input
              value={queryText}
              onChange={(e) => update({ ...filters, query: e.target.value })}
              placeholder="Pesquisar por data ou contexto…"
              className="h-12 rounded-xl bg-card"
            />
          </label>
          <div className="row flex-wrap">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => update({ order: filters.order })}
              >
                {active ? "Limpar" : "Todos"}
              </Button>
              <MonthSelector
                value={selection.anchor}
                active={
                  !!filters.range &&
                  filters.range.from ===
                    periodRange({ period: "month", anchor: selection.anchor })
                      .from &&
                  filters.range.to ===
                    periodRange({ period: "month", anchor: selection.anchor })
                      .to
                }
                onChange={(anchor) => setSelection({ period: "month", anchor })}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setOpen(true)}>
                <SlidersHorizontal className="ui-icon" aria-hidden="true" />
                Filtrar
              </Button>
              <Button
                variant="ghost"
                aria-label={
                  filters.order === "asc"
                    ? "Ordenar pelos mais recentes"
                    : "Ordenar pelos mais antigos"
                }
                onClick={() =>
                  update({
                    ...filters,
                    order: filters.order === "asc" ? "desc" : "asc",
                  })
                }
              >
                {filters.order === "asc" ? (
                  <ArrowUp className="ui-icon" aria-hidden="true" />
                ) : (
                  <ArrowDown className="ui-icon" aria-hidden="true" />
                )}{" "}
                Data
              </Button>
            </div>
          </div>
          {active && (
            <div className="badge-list" aria-label="Filtros ativos">
              {filters.range && (
                <span className="badge">{rangeLabel(filters.range)}</span>
              )}
              {filters.context && (
                <span className="badge">{contextLabel(filters.context)}</span>
              )}
              {filters.lowMood && <span className="badge">Humor baixo</span>}
              {filters.mood && (
                <span className="badge">Humor {filters.mood}/5</span>
              )}
              {filters.stress && (
                <span className="badge">Stress {filters.stress}/5</span>
              )}
              {filters.highStress && (
                <span className="badge">Stress elevado</span>
              )}
            </div>
          )}
          {!result.loading && !result.error && (
            <p className="caption" role="status">
              {filtered.length} {filtered.length === 1 ? "registo" : "registos"}
              {filters.order === "asc"
                ? " · Mais antigos primeiro"
                : " · Mais recentes primeiro"}
            </p>
          )}
          {result.loading ? (
            <DataState state="loading" />
          ) : result.error ? (
            <DataState
              state="error"
              description={result.error.message}
              onRetry={result.refresh}
            />
          ) : filtered.length ? (
            [...groups].map(([month, items]) => (
              <section key={month} className="history-group">
                <h2 className="capitalize">{month}</h2>
                <div className="history-list">
                  {items.map((entry) => (
                    <MoodEntryCard
                      key={entry.id}
                      entry={entry}
                      href={`/bem-estar/historico/${entry.id}?${search}`}
                    />
                  ))}
                </div>
              </section>
            ))
          ) : (
            <DataState
              state="empty"
              title={
                filters.range &&
                selection.period === "month" &&
                !filters.query &&
                !filters.context &&
                !filters.lowMood &&
                !filters.highStress &&
                !filters.mood &&
                !filters.stress
                  ? "Sem registos neste mês"
                  : "Nenhum registo encontrado"
              }
              description="Experimenta outra pesquisa ou remove os filtros."
            >
              <Button onClick={() => update({})}>Limpar filtros</Button>
            </DataState>
          )}
          <HistoryFilters
            key={`${open}-${search}`}
            open={open}
            onOpenChange={setOpen}
            value={filters}
            onApply={update}
          />
        </>
        <ActionLink href={`/bem-estar/evolucao?${query()}`} secondary>
          Ver a minha evolução
          <ChevronRight className="ui-icon" aria-hidden="true" />
        </ActionLink>
      </div>
    </DataBoundary>
  );
}
