import { ActionLink, DataState, PageHeader, Panel, StatCard } from "@/components/data-display/primitives";
import type { pageData } from "@/lib/bem-estar/service";
import { number, rangeLabel } from "../selectors";
import { moodColors, stressColors } from "../colors";
import type { MoodScore } from "../types";
export function Patterns({
  data
}: {
  data: Awaited<ReturnType<typeof pageData>>;
}) {
  const {
    stats: s,
    nav,
    range
  } = data;
  const points = s.padroesPorDiaSemana;
  function labels(field: "mood" | "stress", mode: "max" | "min") {
    const valid = points.filter(p => p[field] !== null);
    if (!valid.length) return "Sem dados";
    const value = Math[mode](...valid.map(p => p[field]!));
    return `${valid.filter(p => p[field] === value).map(p => p.label).join(", ")}: média ${number(value)}/5.`;
  }
  return <div className="page-stack"><PageHeader title="Padrões do período" description={`${rangeLabel(range)} · ${s.totalRegistos} registos`} /><ActionLink href={`/bem-estar/evolucao?${nav.query}`} secondary>Alterar período</ActionLink>
    {s.totalRegistos < 2 ? <DataState state="empty" title={s.totalRegistos ? "A tua evolução está a começar" : "Ainda não há padrões para apresentar"} description="Com mais registos, poderás começar a comparar como te sentiste.">
      <ActionLink href="/bem-estar/registar">Novo registo</ActionLink>
    </DataState> : <>
      <div className="stats">
        <StatCard value={s.diasStressElevado} title="Dias com stress elevado" />
        <StatCard value={s.diasHumorBaixo} title="Dias com humor baixo" />
        <StatCard value={s.registosCansaco} title="Registos com cansaço" />
      </div>
      <div className="dashboard-grid"><Panel>
        <h2>Padrões por dia da semana</h2>
        <div className="chart-table" role="region" aria-label="Tabela de médias por dia da semana" tabIndex={0}>
          <table>
            <caption className="sr-only">Médias de humor e stress por dia da semana</caption>
            <thead>
              <tr>
                <th scope="col">Escala</th>
                {points.map(p => <th scope="col" key={p.key}>
                  {p.label}
                </th>)}
              </tr>
            </thead>
            <tbody>
              {(["mood", "stress"] as const).map(field => <tr key={field}>
                <th scope="row">
                  {field === "mood" ? "Humor" : "Stress"}
                </th>
                {points.map(p => <td key={p.key}>
                  <span className="pattern-cell" style={p[field] === null ? undefined : {
                    background: (field === "mood" ? moodColors : stressColors)[Math.max(1, Math.min(5, Math.round(p[field]!))) as MoodScore].background
                  }}>
                    {number(p[field])}
                  </span>
                </td>)}
              </tr>)}
            </tbody>
          </table>
        </div>
        <p className="caption">Humor 5 = mais positivo · Stress 5 = mais elevado. Médias apenas dos registos existentes.</p>
      </Panel>
        <Panel>
          <h2>Observações do período</h2>
          <h3>Stress mais elevado</h3>
          <p className="quiet">
            {labels("stress", "max")}
          </p>
          <h3>Humor mais positivo</h3>
          <p className="quiet">
            {labels("mood", "max")}
          </p>
          <h3>Humor mais baixo</h3>
          <p className="quiet">
            {labels("mood", "min")}
          </p>
          <p className="caption">Os valores agregados escondem diferenças entre momentos.</p>
        </Panel>
        <Panel>
          <h2>Contextos e coincidências</h2>
          <strong className="stat-value">{s.stressComCansaco} de {s.picosStress}</strong>
          <p className="quiet">Registos com stress elevado em que também foi selecionado «Cansaço».</p>
          <p className="caption">Esta coincidência não demonstra uma relação de causa e efeito.</p>
        </Panel><Panel>
          <h2>Um momento para refletir</h2>
          <p className="quiet">Há alguma situação que gostarias de acompanhar com mais atenção nos próximos registos?</p>
        </Panel></div></>}
    <div className="form-actions">
      <ActionLink href={`/bem-estar/historico?${nav.query}`}>Consultar histórico</ActionLink>
      <ActionLink href={`/bem-estar/evolucao?${nav.query}`} secondary>Voltar ao painel</ActionLink>
    </div></div>;
}
