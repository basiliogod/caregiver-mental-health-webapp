"use client";
import Link from "next/link";
import {
  ActionLink,
  DataState,
  PageHeader,
  Panel,
  StatCard,
} from "@/components/data-display/primitives";
import { useWellbeing } from "../hooks/use-wellbeing";
import { usePeriod } from "../hooks/use-period";
import {
  chartPoints,
  dayKey,
  filterEntries,
  number,
  periodRange,
  rangeLabel,
} from "../selectors";
import { DataBoundary } from "./data-boundary";
import { ChevronRight, Heart, TrendingDown, TrendingUp } from "lucide-react";
import { moodColors, stressColors } from "../colors";
import type { MoodScore } from "../types";
export function Patterns() {
  const { entries } = useWellbeing(),
    { selection, query } = usePeriod();
  const range = periodRange(selection),
    subset = filterEntries(entries, { range }),
    points = chartPoints(entries, selection, true).filter((p) => p.count);
  const stressDays = new Set(
      subset.filter((e) => e.stress >= 4).map((e) => dayKey(e.recordedAt)),
    ).size,
    lowDays = new Set(
      subset.filter((e) => e.mood <= 2).map((e) => dayKey(e.recordedAt)),
    ).size;
  const fatigue = subset.filter((e) => e.contextIds.includes("fatigue")).length;
  const weekView = selection.period === "week";
  const monthlyUnits =
    selection.period === "quarter" || selection.period === "half-year";
  const units =
    selection.period === "fortnight"
      ? 2
      : monthlyUnits
        ? selection.period === "quarter"
          ? 3
          : 6
        : chartPoints(entries, selection).length;
  const high = subset.filter((e) => e.stress >= 4),
    coincident = high.filter((e) => e.contextIds.includes("fatigue")).length;
  const maxStress = points.length
      ? Math.max(...points.map((p) => p.stress ?? 0))
      : null,
    maxMood = points.length
      ? Math.max(...points.map((p) => p.mood ?? 0))
      : null,
    minMood = points.length
      ? Math.min(...points.map((p) => p.mood ?? 5))
      : null;
  function labels(field: "mood" | "stress", value: number | null) {
    return points
      .filter((p) => p[field] === value)
      .map((p) => p.label)
      .join(", ");
  }
  return (
    <DataBoundary>
      <div className="page-stack">
        <PageHeader
          title="Padrões do período"
          description={`${rangeLabel(range)} · ${subset.length} registos ilustrativos`}
        />
        <div className="row">
          <p className="quiet">Período selecionado no painel</p>
          <Link href={`/bem-estar/evolucao?${query()}`} className="link-text">
            Alterar período
            <ChevronRight className="ui-icon" aria-hidden="true" />
          </Link>
        </div>
        {subset.length < 2 ? (
          <DataState
            state="empty"
            title={
              subset.length
                ? "A tua evolução está a começar"
                : "Ainda não há padrões para apresentar"
            }
            description="Com mais registos, poderás começar a comparar como te sentiste."
          >
            <ActionLink href="/bem-estar/registar">Novo registo</ActionLink>
          </DataState>
        ) : (
          <>
            <div className="stats">
              <StatCard
                value={weekView ? stressDays : subset.length}
                title={
                  weekView ? "Dias com stress elevado" : "Registos analisados"
                }
              />
              <StatCard
                value={weekView ? lowDays : units}
                title={
                  weekView
                    ? "Dias com humor baixo"
                    : monthlyUnits
                      ? "Meses analisados"
                      : "Semanas analisadas"
                }
              />
              <StatCard value={fatigue} title="Registos com cansaço" />
            </div>
            <div className="dashboard-grid">
              <Panel>
                <h2>Resumo emocional do período</h2>
                <div
                  className="chart-table"
                  role="region"
                  aria-label="Tabela de médias do período"
                  tabIndex={0}
                >
                  <table>
                    <caption className="sr-only">
                      Médias de humor e stress nos intervalos com registos
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Escala</th>
                        {points.map((p) => (
                          <th scope="col" key={p.key}>
                            {p.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(["mood", "stress"] as const).map((field) => (
                        <tr key={field}>
                          <th scope="row">
                            {field === "mood" ? "Humor" : "Stress"}
                          </th>
                          {points.map((point) => (
                            <td key={point.key}>
                              <span
                                className="pattern-cell"
                                style={{
                                  background: (field === "mood"
                                    ? moodColors
                                    : stressColors)[
                                    Math.max(
                                      1,
                                      Math.min(
                                        5,
                                        Math.round(point[field] ?? 3),
                                      ),
                                    ) as MoodScore
                                  ].background,
                                }}
                              >
                                {number(point[field])}
                              </span>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="caption">
                  Humor 5 = mais positivo · Stress 5 = mais elevado. Médias
                  apenas dos registos existentes.
                </p>
              </Panel>
              <Panel>
                <h2>Observações do período</h2>
                <div>
                  <h3 className="icon-text">
                    <TrendingUp className="ui-icon" aria-hidden="true" />
                    Stress mais elevado
                  </h3>
                  <p className="quiet">
                    {labels("stress", maxStress)}: média {number(maxStress)}/5.
                  </p>
                </div>
                <div>
                  <h3 className="icon-text">
                    <Heart className="ui-icon" aria-hidden="true" />
                    Humor mais positivo
                  </h3>
                  <p className="quiet">
                    {labels("mood", maxMood)}: média {number(maxMood)}/5.
                  </p>
                </div>
                <div>
                  <h3 className="icon-text">
                    <TrendingDown className="ui-icon" aria-hidden="true" />
                    Humor mais baixo
                  </h3>
                  <p className="quiet">
                    {labels("mood", minMood)}: média {number(minMood)}/5. Os
                    valores agregados escondem diferenças entre momentos.
                  </p>
                </div>
              </Panel>
              <Panel>
                <h2>Contextos e coincidências</h2>
                <strong className="stat-value">
                  {coincident} de {high.length}
                </strong>
                <p className="quiet">
                  Registos com stress elevado em que também foi selecionado
                  «Cansaço».
                </p>
                <p className="caption">
                  Esta coincidência não demonstra uma relação de causa e efeito.
                </p>
              </Panel>
              <Panel>
                <h2>Um momento para refletir</h2>
                <p className="quiet">
                  Há alguma situação que gostarias de acompanhar com mais
                  atenção nos próximos registos?
                </p>
              </Panel>
            </div>
          </>
        )}
        <div className="form-actions">
          <ActionLink href={`/bem-estar/historico?${query()}`}>
            Consultar histórico
          </ActionLink>
          <ActionLink href={`/bem-estar/evolucao?${query()}`} secondary>
            Voltar ao painel
          </ActionLink>
        </div>
      </div>
    </DataBoundary>
  );
}
