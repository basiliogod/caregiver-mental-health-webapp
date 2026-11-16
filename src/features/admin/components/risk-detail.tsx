"use client";
import { useId, useState } from "react";
import Link from "next/link";
import { Asset } from "@/components/layout/asset";
import { DataState, PageHeader } from "@/components/data-display/primitives";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api, useApi, type ApiError } from "../api";
import { estadoLabel, formatDia, janela14Dias, riscoLabel } from "../format";
import type { AlertaDetalhe } from "../types";
import { useAdmin } from "./admin-shell";

const LIST = "/admin/cuidadores-risco";
const NOTA_MAX = 500;

export function RiskDetail({ id }: { id: string }) {
  const detalhe = useApi<{ alerta: AlertaDetalhe }>(
    `/api/admin/cuidadores-risco/${id}`,
  );
  if (detalhe.loading) return <DataState state="loading" />;
  if (detalhe.error || !detalhe.data)
    return (
      <div className="page-stack admin-stack form-container">
        <DataState
          state="error"
          description={
            detalhe.error?.message ?? "Não foi possível carregar o cuidador."
          }
          onRetry={detalhe.error?.status === 404 ? undefined : detalhe.refresh}
        />
        <Link href={LIST} className="cta cta-outline cta-lg">
          Voltar aos cuidadores em risco
        </Link>
      </div>
    );
  const { alerta } = detalhe.data;
  // Reinicia o estado local se o acompanhamento mudar no servidor.
  return (
    <RiskDetailView
      key={`${alerta.estado}|${alerta.notaInterna ?? ""}`}
      alerta={alerta}
    />
  );
}

function MoodChart({ alerta }: { alerta: AlertaDetalhe }) {
  const dias = janela14Dias(alerta.evolucao14Dias);
  return (
    <section className="admin-card static">
      <h2>Evolução do humor · últimos 14 dias</h2>
      {alerta.evolucao14Dias.length ? (
        <ol className="mood-bars">
          {dias.map((dia) => {
            const label =
              dia.humor === null
                ? `${formatDia(dia.data)}: sem registo`
                : `${formatDia(dia.data)}: humor ${dia.humor.toLocaleString("pt-PT")} de 5`;
            return (
              <li
                key={dia.data}
                title={label}
                data-empty={dia.humor === null || undefined}
                style={
                  dia.humor === null
                    ? undefined
                    : { height: `${(dia.humor / 5) * 100}%` }
                }
              >
                <span className="sr-only">{label}</span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="quiet">Sem registos de humor nos últimos 14 dias.</p>
      )}
    </section>
  );
}

function RiskDetailView({ alerta }: { alerta: AlertaDetalhe }) {
  const { refreshAlertas, showToast } = useAdmin();
  const notaId = useId();
  const [estado, setEstado] = useState(alerta.estado);
  const [nota, setNota] = useState(alerta.notaInterna ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendente = estado === "PENDENTE";
  const alto = alerta.nivelRisco === "RISCO_ALTO";

  async function copy() {
    try {
      await navigator.clipboard.writeText(alerta.cuidador.contactoEmail);
      showToast({
        title: "Contacto copiado",
        description: "O email está na área de transferência.",
      });
    } catch {
      showToast({
        title: "Não foi possível copiar",
        description: "Usa o botão «Contactar por email».",
        tone: "error",
      });
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api(`/api/admin/cuidadores-risco/${alerta.id}`, {
        method: "PATCH",
        body: {
          notaInterna: nota,
          ...(pendente && { estado: "CONTACTADO" }),
        },
      });
      if (pendente) {
        setEstado("CONTACTADO");
        refreshAlertas();
      }
      showToast(
        pendente
          ? {
              title: "Marcado como contactado",
              description: "O cuidador passou para a lista de contactados.",
            }
          : {
              title: "Nota guardada",
              description: "A nota interna foi atualizada.",
            },
      );
    } catch (failure) {
      setError((failure as ApiError).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="page-stack admin-stack form-container"
      onSubmit={save}
      noValidate
    >
      <PageHeader
        title={alerta.cuidador.pseudonimo}
        description="Resumo mínimo para contacto de apoio."
      />
      {pendente ? (
        <div className={`banner ${alto ? "error" : "warning"}`}>
          <strong>
            {riscoLabel(alerta.nivelRisco)} · contacto recomendado
          </strong>
          <p>
            Entra em contacto com este cuidador para saber como está e oferecer
            apoio.
          </p>
        </div>
      ) : (
        <div className="banner success" role="status">
          <strong>{estadoLabel(estado)}</strong>
          <p>Este cuidador já foi contactado pela equipa de apoio.</p>
        </div>
      )}
      <section className="admin-card static tight">
        <h2>Motivos do alerta</h2>
        <ul className="reason-list">
          {alerta.motivos.map((motivo) => (
            <li key={motivo}>{motivo}</li>
          ))}
        </ul>
      </section>
      <MoodChart alerta={alerta} />
      <section className="admin-card static">
        <h2>Contacto</h2>
        <div className="row contact-row">
          <span>{alerta.cuidador.contactoOfuscado}</span>
          <button type="button" className="copy-link" onClick={copy}>
            Copiar<span className="sr-only"> email</span>
          </button>
        </div>
        {/* O endereço completo nunca é escrito na página. */}
        <Button
          type="button"
          className="cta cta-outline cta-contact"
          onClick={() => {
            window.location.href = `mailto:${alerta.cuidador.contactoEmail}`;
          }}
        >
          <Asset name="imgIconeEmail" className="header-asset" />
          Contactar por email
        </Button>
      </section>
      <div className="admin-field">
        <label htmlFor={notaId}>Nota interna (opcional)</label>
        <Textarea
          id={notaId}
          value={nota}
          maxLength={NOTA_MAX}
          onChange={(event) => setNota(event.target.value)}
          placeholder="Ex.: contactado por email; combinou-se nova conversa…"
        />
      </div>
      {error && (
        <p className="banner error compact" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" className="cta cta-lg" disabled={saving}>
        {saving
          ? "A guardar…"
          : pendente
            ? "Marcar como contactado"
            : "Guardar nota"}
      </Button>
    </form>
  );
}
