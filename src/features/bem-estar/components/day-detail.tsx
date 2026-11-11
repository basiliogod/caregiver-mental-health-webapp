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
  addDays,
  average,
  calendarDate,
  dateKey,
  filterEntries,
  formatDate,
  number,
  periodRange,
} from "../selectors";
import { DISCLAIMER } from "../content";
import { MoodEntryCard, MoodEntryDetails } from "./mood-entry";
import { DataBoundary } from "./data-boundary";
import { ChevronLeft, ChevronRight, Heart } from "lucide-react";
export function DayDetail({ date }: { date: string }) {
  const { entries } = useWellbeing(),
    { query } = usePeriod();
  const valid =
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(calendarDate(date).getTime()) &&
    dateKey(calendarDate(date)) === date;
  const subset = valid
    ? filterEntries(entries, { range: { from: date, to: date } })
    : [];
  const week = valid
    ? filterEntries(entries, {
        range: periodRange({ period: "week", anchor: date }),
      })
    : [];
  return (
    <DataBoundary>
      <div className="form-container page-stack">
        <PageHeader
          title={
            valid
              ? formatDate(date, {
                  weekday: "long",
                  day: "numeric",
                  month: "short",
                })
              : "Data inválida"
          }
          description={`${subset.length} ${subset.length === 1 ? "registo emocional" : "registos emocionais"} · Dados ilustrativos`}
        />
        {valid && (
          <div className="row">
            <Link
              className="link-text"
              aria-label="Dia anterior"
              href={`/bem-estar/evolucao/dia/${addDays(date, -1)}?${query()}`}
            >
              <ChevronLeft className="ui-icon" aria-hidden="true" />
              Anterior
            </Link>
            <span className="quiet">{formatDate(date)}</span>
            <Link
              className="link-text"
              aria-label="Dia seguinte"
              href={`/bem-estar/evolucao/dia/${addDays(date, 1)}?${query()}`}
            >
              Seguinte
              <ChevronRight className="ui-icon" aria-hidden="true" />
            </Link>
          </div>
        )}
        {subset.length ? (
          <>
            {subset.length === 1 ? (
              <MoodEntryDetails entry={subset[0]} />
            ) : (
              <>
                <div className="two-col">
                  <StatCard
                    title="Humor médio"
                    value={number(average(subset, "mood"))}
                  />
                  <StatCard
                    title="Stress médio"
                    value={number(average(subset, "stress"))}
                  />
                </div>
                {subset.map((entry) => (
                  <MoodEntryCard
                    key={entry.id}
                    entry={entry}
                    href={`/bem-estar/historico/${entry.id}?${query()}`}
                  />
                ))}
              </>
            )}
            <Panel>
              <h2>Comparação com a semana</h2>
              <div className="two-col">
                {(["mood", "stress"] as const).map((field) => (
                  <div key={field}>
                    <h3>{field === "mood" ? "Humor" : "Stress"}</h3>
                    <p className="quiet">
                      Dia: {number(average(subset, field))}
                    </p>
                    <p className="quiet">
                      Média semanal: {number(average(week, field))}
                    </p>
                  </div>
                ))}
              </div>
            </Panel>
            {subset.length === 1 && (
              <ActionLink
                href={`/bem-estar/historico/${subset[0].id}?${query()}`}
              >
                Ver registo completo
                <ChevronRight className="ui-icon" aria-hidden="true" />
              </ActionLink>
            )}
          </>
        ) : (
          <DataState
            state="empty"
            title="Sem registos neste dia"
            description={
              valid
                ? "Não há registos emocionais nesta data."
                : "Escolhe uma data válida para consultar os registos."
            }
          >
            <ActionLink href="/bem-estar/registar">Novo registo</ActionLink>
          </DataState>
        )}
        <p className="notice icon-text">
          <Heart className="ui-icon" aria-hidden="true" />
          {DISCLAIMER}
        </p>
        <ActionLink href={`/bem-estar/evolucao?${query()}`} secondary>
          Voltar à evolução
        </ActionLink>
      </div>
    </DataBoundary>
  );
}
