"use client";
import { useState } from "react";
import Link from "next/link";
import { Asset } from "@/components/layout/asset";
import { DataState, PageHeader } from "@/components/data-display/primitives";
import { useApi } from "../api";
import {
  diasDesde,
  estadoLabel,
  pluralCuidadores,
  riscoLabel,
} from "../format";
import {
  FILTROS_RISCO,
  type AlertaResumo,
  type FiltroRisco,
  type ListaAlertas,
} from "../types";

const EMPTY: Record<FiltroRisco, { title: string; description: string }> = {
  por_contactar: {
    title: "Ninguém por contactar",
    description: "Todos os cuidadores sinalizados já foram contactados.",
  },
  contactados: {
    title: "Ainda sem contactos",
    description: "Os cuidadores que marcares como contactados aparecem aqui.",
  },
  todos: {
    title: "Sem cuidadores em risco",
    description: "Não há alertas de sobrecarga neste momento.",
  },
};

function RiskCard({ alerta }: { alerta: AlertaResumo }) {
  const pendente = alerta.estado === "PENDENTE";
  const tone = !pendente
    ? "success"
    : alerta.nivelRisco === "RISCO_ALTO"
      ? "error"
      : "warning";
  return (
    <li>
      <Link
        href={`/admin/cuidadores-risco/${alerta.id}`}
        className="admin-card"
      >
        <div className="row">
          <h2>{alerta.cuidador.pseudonimo}</h2>
          <span className={`status-chip ${tone}`}>
            {pendente ? riscoLabel(alerta.nivelRisco) : "Contactado"}
          </span>
        </div>
        <p className="risk-reason">
          {alerta.motivoAlerta.split(" | ").join(" · ")}
        </p>
        <div className="row risk-meta">
          <span>
            Último registo: {diasDesde(alerta.cuidador.ultimoRegistoEm)} ·{" "}
            {estadoLabel(alerta.estado)}
          </span>
          <span className="risk-more">Ver detalhe ›</span>
        </div>
      </Link>
    </li>
  );
}

export function RiskList() {
  const [filtro, setFiltro] = useState<FiltroRisco>("por_contactar");
  const lista = useApi<ListaAlertas>(
    `/api/admin/cuidadores-risco?filtro=${filtro}`,
  );
  const total = lista.data?.totalPorContactar ?? null;

  return (
    <div className="page-stack admin-stack form-container">
      <PageHeader
        title="Cuidadores em risco"
        description="Acompanha quem pode precisar de apoio."
      />
      {!!total && (
        <div className="banner warning">
          <strong>{pluralCuidadores(total)} por contactar</strong>
          <p>
            Recomenda-se entrar em contacto com estes cuidadores para saber como
            estão.
          </p>
        </div>
      )}
      <div className="risk-section">
        <div className="chip-row" role="group" aria-label="Filtrar por estado">
          {FILTROS_RISCO.map((item) => (
            <button
              key={item.value}
              type="button"
              className="filter-chip"
              aria-pressed={filtro === item.value}
              onClick={() => setFiltro(item.value)}
            >
              {item.label}
              {item.value === "por_contactar" &&
                total !== null &&
                ` (${total})`}
            </button>
          ))}
        </div>
        {lista.loading ? (
          <DataState state="loading" />
        ) : lista.error ? (
          <DataState
            state="error"
            description={lista.error.message}
            onRetry={lista.refresh}
          />
        ) : lista.data?.alertas.length ? (
          <ul className="admin-list compact">
            {lista.data.alertas.map((alerta) => (
              <RiskCard key={alerta.id} alerta={alerta} />
            ))}
          </ul>
        ) : (
          <DataState state="empty" {...EMPTY[filtro]} />
        )}
      </div>
      <p className="privacy-note">
        <Asset name="imgIconeCadeado" className="header-asset" />
        <span>
          O administrador vê apenas dados mínimos: nunca o conteúdo das
          conversas.
        </span>
      </p>
    </div>
  );
}
