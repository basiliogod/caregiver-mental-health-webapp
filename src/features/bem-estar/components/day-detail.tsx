import Link from "next/link";
import { ActionLink, DataState, PageHeader, Panel, StatCard } from "@/components/data-display/primitives";
import { addDays, formatDate, number } from "../selectors";
import type { pageData } from "@/lib/bem-estar/service";
import { MoodEntryCard, MoodEntryDetails } from "./mood-entry";
import { DISCLAIMER } from "../presentation";
export function DayDetail({
  date,
  day,
  week
}: {
  date: string;
  day: Awaited<ReturnType<typeof pageData>>;
  week: Awaited<ReturnType<typeof pageData>>;
}) {
  const {
    entries,
    nav,
    stats
  } = day;
  return <div className="form-container page-stack"><PageHeader title={formatDate(date, {
    weekday: "long",
    day: "numeric",
    month: "short"
  })} description={`${entries.length} ${entries.length === 1 ? "registo emocional" : "registos emocionais"}`} /><div className="row">
      <Link className="link-text" aria-label="Dia anterior" href={`/bem-estar/evolucao/dia/${addDays(date, -1)}?${nav.query}`}>Anterior</Link>
      <span>
        {formatDate(date)}
      </span>
      <Link className="link-text" aria-label="Dia seguinte" href={`/bem-estar/evolucao/dia/${addDays(date, 1)}?${nav.query}`}>Seguinte</Link>
    </div>
    {entries.length ? <>
      {entries.length === 1 ? <MoodEntryDetails entry={entries[0]} /> : <>
        <div className="two-col">
          <StatCard title="Humor médio" value={number(stats.humorMedio)} />
          <StatCard title="Stress médio" value={number(stats.stressMedio)} />
        </div>
        {entries.map(e => <MoodEntryCard key={e.id} entry={e} href={`/bem-estar/historico/${e.id}?${nav.query}`} />)}
      </>}
      <Panel>
        <h2>Comparação com a semana</h2>
        <div className="two-col">
          {(["humorMedio", "stressMedio"] as const).map(f => <div key={f}>
            <h3>
              {f === "humorMedio" ? "Humor" : "Stress"}
            </h3>
            <p className="quiet">Dia: {number(stats[f])}</p>
            <p className="quiet">Média semanal: {number(week.stats[f])}</p>
          </div>)}
        </div>
      </Panel>
      {entries.length === 1 && <ActionLink href={`/bem-estar/historico/${entries[0].id}?${nav.query}`}>Ver registo completo</ActionLink>}
    </> : <DataState state="empty" title="Sem registos neste dia" description="Não há registos emocionais nesta data.">
      <ActionLink href="/bem-estar/registar">Novo registo</ActionLink>
    </DataState>}
    <p className="notice">
      {DISCLAIMER}
    </p><ActionLink href={`/bem-estar/evolucao?${week.nav.query}`} secondary>Voltar ? evolução</ActionLink></div>;
}
