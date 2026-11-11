"use client";
import Link from "next/link";
import {
  ActionLink,
  PageHeader,
  Panel,
} from "@/components/data-display/primitives";
import { Asset } from "@/components/layout/asset";
import { useWellbeing } from "../hooks/use-wellbeing";
import { formatDate } from "../selectors";
import { EntryMetrics } from "./mood-entry";
import { DataBoundary } from "./data-boundary";
import { ChartNoAxesCombined, ChevronRight, History } from "lucide-react";
export function Overview() {
  const { entries } = useWellbeing(),
    latest = entries[0];
  return (
    <DataBoundary>
      <div className="page-stack overview">
        <PageHeader
          title="O teu bem-estar"
          description="Um espaço para cuidares também de ti."
        />
        <div className="dashboard-grid">
          <div className="page-stack">
            <section className="hero">
              <div className="hero-intro">
                <Asset name="imgMascoteVetorial2" />
                <div>
                  <h2>Uma pausa para ti</h2>
                  <p>Como te sentes neste momento?</p>
                </div>
              </div>
              <ActionLink href="/bem-estar/registar">
                Registar como me sinto
              </ActionLink>
            </section>
            {latest ? (
              <Panel>
                <div className="row">
                  <h2>O teu último registo</h2>
                  <span className="caption">
                    {formatDate(latest.recordedAt)}
                  </span>
                </div>
                <EntryMetrics entry={latest} />
                <Link
                  href={`/bem-estar/historico/${latest.id}`}
                  className="link-text self-end"
                >
                  Ver detalhes
                  <ChevronRight className="ui-icon" aria-hidden="true" />
                </Link>
              </Panel>
            ) : (
              <Panel>
                <h2>O teu primeiro registo</h2>
                <p className="quiet">
                  Um momento para cuidares de ti. Podes começar quando quiseres,
                  ao teu ritmo.
                </p>
              </Panel>
            )}
          </div>
          <section className="page-stack mt-4 md:mt-0">
            <h2>Explorar o meu bem-estar</h2>
            <div className="two-col">
              <Link href="/bem-estar/evolucao">
                <Panel>
                  <ChartNoAxesCombined className="ui-icon" aria-hidden="true" />
                  <h3>A minha evolução</h3>
                  <p className="caption">Acompanha a tua evolução</p>
                </Panel>
              </Link>
              <Link href="/bem-estar/historico">
                <Panel>
                  <History className="ui-icon" aria-hidden="true" />
                  <h3>Histórico</h3>
                  <p className="caption">Consulta os teus registos</p>
                </Panel>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </DataBoundary>
  );
}
