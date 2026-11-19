import Link from "next/link";
import { ActionLink, DataState, PageHeader, Panel, StatCard } from "@/components/data-display/primitives";
import { number } from "../selectors";
import { PeriodWidget } from "./period-widget";
import { EntryMetrics } from "./mood-entry";
import { HighlightCard } from "./highlight-card";
import { PointEntries } from "./point-entries";
import { EvolutionChart } from "./evolution-chart";
import type { pageData } from "@/lib/bem-estar/service";
export function Evolution({
  data
}: {
  data: Awaited<ReturnType<typeof pageData>>;
}) {
  const {
    entries,
    hasAny,
    stats,
    nav,
    preferences
  } = data;
  const query = nav.query;
  const points = stats.pontosGrafico.map(p => ({
    key: p.key,
    label: p.label,
    fullLabel: p.fullLabel,
    range: p.range,
    mood: p.mood,
    stress: p.stress,
    count: p.count,
    href: p.href.includes("?") ? p.href : `${p.href}?${query}`
  }));
  return <div className="page-stack">
    <PageHeader title="A tua evolução" description="Acompanha como te tens sentido ao longo do tempo." />
    <PeriodWidget nav={nav} preferences={preferences} />
    {!entries.length ? <DataState state="empty" title={hasAny ? nav.selection.period === "month" ? "Sem registos neste mês" : "Sem registos neste período" : "A evolução começa aqui"} description={hasAny ? "Escolhe outro período ou faz um novo registo." : "Ainda não tens registos emocionais. Com o tempo, poderás acompanhar a evolução do humor e do stress."}>
      <ActionLink href="/bem-estar/registar">
        {hasAny ? "Fazer um registo" : "Fazer o meu primeiro registo"}
      </ActionLink>
    </DataState> : entries.length === 1 ? <>
      <PageHeader title="Já tens um registo" description="O primeiro passo para acompanhares o teu bem-estar." />
      <Panel>
        <h2>O teu registo</h2>
        <EntryMetrics entry={entries[0]} large />
        <p className="notice">Com um registo ainda não é possível observar tendências.</p>
        <ActionLink href={`/bem-estar/historico/${entries[0].id}?${query}`}>Ver registo</ActionLink>
        <ActionLink href="/bem-estar/registar" secondary>Novo registo</ActionLink>
      </Panel>
    </> : <>
      <div className="stats">
        <StatCard title="Registos" value={stats.totalRegistos} description="neste período" />
        <StatCard title="Humor médio" value={number(stats.humorMedio)} description="de 5" />
        <StatCard title="Stress médio" value={number(stats.stressMedio)} description="de 5" />
      </div>
      <div className="dashboard-grid"><Panel className="chart-panel">
        <div className="row">
          <h2>Evolução emocional</h2>
          <span className="caption">Escala 1–5</span>
        </div>
        <EvolutionChart points={points} details={Object.fromEntries(stats.pontosGrafico.map(p => [p.key, <PointEntries key={p.key} entries={p.entries} query={query} />]))} />
      </Panel>
        <div className="page-stack">
          <div className="row">
            <h2>Dias em destaque</h2>
            <Link className="link-text" href={`/bem-estar/historico?${query}`}>Ver histórico</Link>
          </div>
          <div className="two-col" data-testid="highlights">
            {stats.destaques.map(h => <HighlightCard key={h.field} highlight={h} href={`/bem-estar/historico?${query}&${h.field}=${h.score}`} />)}
          </div>
          <Panel>
            <h2>Contextos mais registados</h2>
            {stats.contextosMaisRegistados.length ? stats.contextosMaisRegistados.slice(0, 3).map(c => <Link key={c.id} className="row min-h-11 text-sm" href={`/bem-estar/historico?${query}&context=${c.id}`}>
              <span>
                {c.label}
              </span>
              <strong>{c.count} {c.count === 1 ? "registo" : "registos"}</strong>
            </Link>) : <p className="quiet">Não foram indicados contextos.</p>}
            <p className="caption">Um registo pode incluir vários contextos.</p>
          </Panel>
        </div></div>
      <p className="notice">
        {stats.picosStress ? "Tiveste alguns momentos de maior stress. Uma pequena pausa pode fazer-te bem." : "Reservar um momento para ti também é uma forma de cuidar."}
      </p><Link className="link-text" href="/recursos">Explorar recursos de apoio</Link>
      <div className="form-actions">
        <ActionLink href={`/bem-estar/padroes?${query}`}>Ver padrões</ActionLink>
        <ActionLink href={`/bem-estar/historico?${query}`} secondary>Ver histórico</ActionLink>
      </div></>}
  </div>;
}
