"use client";
import Link from "next/link";
import { useState } from "react";
import {
  ActionLink,
  DataState,
  PageHeader,
  Panel,
  StatCard,
} from "@/components/data-display/primitives";
import {
  TimeSeriesChart,
  type ChartSeries,
} from "@/components/data-display/time-series-chart";
import { useWellbeing } from "../hooks/use-wellbeing";
import { useEntries } from "../hooks/use-entries";
import { usePeriod } from "../hooks/use-period";
import {
  average,
  chartPoints,
  contextCounts,
  filterEntries,
  number,
  periodRange,
  highlights,
} from "../selectors";
import type { ChartPoint } from "../types";
import { DataBoundary } from "./data-boundary";
import { PeriodControls, PeriodPreferencesSheet } from "./period-controls";
import { EntryMetrics } from "./mood-entry";
import { HighlightCard } from "./highlight-card";
import { PointEntries } from "./point-entries";
import { ChevronRight } from "lucide-react";
export const EMOTION_SERIES: readonly ChartSeries[] = [
  { key: "mood", label: "Humor", color: "var(--chart-1)" },
  { key: "stress", label: "Stress", color: "var(--chart-2)", dashed: true },
];
export function Evolution() {
  const { entries, preferences, savePreferences } = useWellbeing(),
    { selection, query, setSelection, ready } = usePeriod();
  const [open, setOpen] = useState(false);
  const range = periodRange(selection);
  const periodData = useEntries({ range }, ready);
  const subset = periodData.entries,
    points = chartPoints(subset, selection),
    contexts = contextCounts(subset);
  const featured = highlights(subset);
  function destination(point: ChartPoint) {
    return point.range.from === point.range.to
      ? `/bem-estar/evolucao/dia/${point.range.from}?${query()}`
      : `/bem-estar/historico?${query()}&from=${point.range.from}&to=${point.range.to}`;
  }
  return (
    <DataBoundary>
      <div className="page-stack">
        <PageHeader
          title="A tua evolução"
          description="Acompanha como te tens sentido ao longo do tempo."
        />
        <PeriodControls
          selection={selection}
          preferences={preferences}
          onChange={setSelection}
          onCustomize={() => setOpen(true)}
        />
        {periodData.loading ? (
          <DataState state="loading" />
        ) : periodData.error ? (
          <DataState
            state="error"
            description={periodData.error.message}
            onRetry={periodData.refresh}
          />
        ) : subset.length === 0 ? (
          <DataState
            state="empty"
            title={
              entries.length
                ? selection.period === "month"
                  ? "Sem registos neste mês"
                  : "Sem registos neste período"
                : "A evolução começa aqui"
            }
            description={
              entries.length
                ? "Escolhe outro período ou faz um novo registo."
                : "Ainda não tens registos emocionais. Com o tempo, poderás acompanhar a evolução do humor e do stress."
            }
          >
            <ActionLink href="/bem-estar/registar">
              {entries.length
                ? "Fazer um registo"
                : "Fazer o meu primeiro registo"}
            </ActionLink>
            <Panel>
              <h2>Como funciona?</h2>
              <p className="quiet">
                1. Como te sentes? Escolhe o teu estado de ânimo.
              </p>
              <p className="quiet">
                2. Qual é o teu stress? Indica o teu nível de stress.
              </p>
              <p className="quiet">
                3. O que contribuiu? Acrescenta contextos ou uma nota, se
                quiseres.
              </p>
            </Panel>
          </DataState>
        ) : subset.length === 1 ? (
          <>
            <PageHeader
              title="Já tens um registo"
              description="O primeiro passo para acompanhares o teu bem-estar."
            />
            <Panel>
              <h2>O teu registo</h2>
              <EntryMetrics entry={subset[0]} large />
              <p className="notice">
                Com um registo ainda não é possível observar tendências. Podes
                voltar a registar quando quiseres, sem pressões.
              </p>
              <ActionLink
                href={`/bem-estar/historico/${subset[0].id}?${query()}`}
              >
                Ver registo
              </ActionLink>
              <ActionLink href="/bem-estar/registar" secondary>
                Novo registo
              </ActionLink>
            </Panel>
          </>
        ) : (
          <>
            <div className="stats">
              <StatCard
                title="Registos"
                value={subset.length}
                description="neste período"
              />
              <StatCard
                title="Humor médio"
                value={number(average(subset, "mood"))}
                description="de 5"
              />
              <StatCard
                title="Stress médio"
                value={number(average(subset, "stress"))}
                description="de 5"
              />
            </div>
            <div className="dashboard-grid">
              <Panel className="chart-panel">
                <div className="row">
                  <h2>Evolução emocional</h2>
                  <span className="caption">Escala 1–5</span>
                </div>
                <TimeSeriesChart
                  key={`${selection.period}-${selection.anchor}`}
                  points={points}
                  series={EMOTION_SERIES}
                  onPointSelect={destination}
                  renderPointDetails={(point) => (
                    <PointEntries
                      entries={filterEntries(subset, {
                        range: point.range,
                        order: "asc",
                      })}
                      query={query()}
                    />
                  )}
                />
              </Panel>
              <div className="page-stack">
                <div className="row">
                  <h2>Dias em destaque</h2>
                  <Link
                    className="link-text"
                    href={`/bem-estar/historico?${query()}`}
                  >
                    Ver histórico
                    <ChevronRight className="ui-icon" aria-hidden="true" />
                  </Link>
                </div>
                <div className="two-col" data-testid="highlights">
                  {featured.map((highlight) => (
                    <HighlightCard
                      key={highlight.field}
                      highlight={highlight}
                      href={`/bem-estar/historico?${query()}&${highlight.field}=${highlight.score}`}
                    />
                  ))}
                </div>
                <Panel>
                  <h2>Contextos mais registados</h2>
                  {contexts.length ? (
                    contexts.slice(0, 3).map((context) => (
                      <Link
                        key={context.id}
                        className="row min-h-11 text-sm"
                        href={`/bem-estar/historico?${query()}&context=${context.id}`}
                      >
                        <span>{context.label}</span>
                        <strong>
                          {context.count}{" "}
                          {context.count === 1 ? "registo" : "registos"}
                        </strong>
                      </Link>
                    ))
                  ) : (
                    <p className="quiet">Não foram indicados contextos.</p>
                  )}
                  <p className="caption">
                    Um registo pode incluir vários contextos.
                  </p>
                </Panel>
              </div>
            </div>
            <p className="notice">
              {subset.some((e) => e.stress >= 4)
                ? "Tiveste alguns momentos de maior stress. Uma pequena pausa pode fazer-te bem."
                : "Reservar um momento para ti também é uma forma de cuidar."}
            </p>
            <Link className="link-text" href="/recursos">
              Explorar recursos de apoio
            </Link>
            <div className="form-actions">
              <ActionLink href={`/bem-estar/padroes?${query()}`}>
                Ver padrões
              </ActionLink>
              <ActionLink href={`/bem-estar/historico?${query()}`} secondary>
                Ver histórico
              </ActionLink>
            </div>
          </>
        )}
        <PeriodPreferencesSheet
          key={`${open}-${preferences.join()}`}
          open={open}
          onOpenChange={setOpen}
          value={preferences}
          onSave={async (next) => {
            const result = await savePreferences(next);
            if (!result.ok) return result.error.message;
            if (!next.includes(selection.period))
              setSelection({ ...selection, period: next[0] });
            return null;
          }}
        />
      </div>
    </DataBoundary>
  );
}
