import { ActionLink, DataState, PageHeader, Panel } from "@/components/data-display/primitives";
import { CONTEXTS } from "@/lib/bem-estar/catalog";
import type { pageData } from "@/lib/bem-estar/service";
import { rangeLabel, formatDate, shiftPeriod } from "../selectors";
import { HistoryToolbar } from "./history-toolbar";
import { MoodEntryCard } from "./mood-entry";
export function History({
  data,
  query
}: {
  data: Awaited<ReturnType<typeof pageData>>;
  query: string;
}) {
  const {
    entries,
    hasAny,
    filters,
    nav
  } = data;
  const search = new URLSearchParams(query);
  const deleted = search.get("deleted") === "1";
  search.delete("deleted");
  const groups = Map.groupBy(entries, e => e.monthLabel);
  return <div className="page-stack history-page"><PageHeader title={hasAny ? "Registos emocionais" : "Ainda não há registos"} description={hasAny ? "Consulta e gere as tuas entradas anteriores." : "Quando guardares um registo, aparecerá aqui."} />
    {deleted && <Panel><h2>Registo apagado</h2><p className="notice success" role="status">O registo foi removido com sucesso.</p><ActionLink href={`/bem-estar/historico?${search}`} secondary>Voltar ao histórico</ActionLink></Panel>}
    <HistoryToolbar key={nav.selection.anchor.slice(0, 7)} filters={filters} anchor={nav.selection.anchor} contexts={[...CONTEXTS]} query={query} monthNav={{
      label: formatDate(nav.selection.anchor, {
        month: "long",
        year: "numeric"
      }),
      previous: shiftPeriod({
        period: "month",
        anchor: nav.selection.anchor
      }, -1).anchor,
      next: shiftPeriod({
        period: "month",
        anchor: nav.selection.anchor
      }, 1).anchor
    }} />
    <div className="badge-list" aria-label="Filtros ativos">
      {filters.range && <span className="badge">
        {rangeLabel(filters.range)}
      </span>}
      {filters.context && <span className="badge">
        {CONTEXTS.find(c => c.id === filters.context)!.label}
      </span>}
      {filters.lowMood && <span className="badge">Humor baixo</span>}
      {filters.highStress && <span className="badge">Stress elevado</span>}
      {filters.mood && <span className="badge">Humor {filters.mood}/5</span>}
      {filters.stress && <span className="badge">Stress {filters.stress}/5</span>}
    </div>
    <p className="caption" role="status">{entries.length} {entries.length === 1 ? "registo" : "registos"} · {filters.order === "asc" ? "Mais antigos primeiro" : "Mais recentes primeiro"}</p>
    {entries.length ? [...groups].map(([month, items]) => <section key={month} className="history-group">
      <h2 className="capitalize">
        {month}
      </h2>
      <div className="history-list">
        {items.map(e => <MoodEntryCard key={e.id} entry={e} href={`/bem-estar/historico/${e.id}?${query}`} />)}
      </div>
    </section>) : <DataState state="empty" title={!hasAny ? "A evolução começa aqui" : filters.range && !filters.query && !filters.context && !filters.lowMood && !filters.highStress && !filters.mood && !filters.stress ? "Sem registos neste período" : "Nenhum registo encontrado"} description={!hasAny ? "Faz o teu primeiro registo emocional." : "Escolhe outro mês ou remove os filtros."}>
      <ActionLink href={!hasAny ? "/bem-estar/registar" : "/bem-estar/historico?scope=all"}>
        {!hasAny ? "Fazer o meu primeiro registo" : "Limpar filtros"}
      </ActionLink>
    </DataState>}
    <ActionLink href={`/bem-estar/evolucao?${nav.query}`} secondary>Ver a minha evolução</ActionLink></div>;
}
