"use client";
import { useState } from "react";
import Link from "next/link";
import { Asset } from "@/components/layout/asset";
import { DataState, PageHeader } from "@/components/data-display/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, useApi, type ApiError } from "../api";
import { pluralCuidadores } from "../format";
import { categoriaLabel, type Recurso } from "../types";
import { useAdmin } from "./admin-shell";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";

function matches(recurso: Recurso, query: string): boolean {
  const term = query.trim().toLocaleLowerCase("pt-PT");
  if (!term) return true;
  return [
    recurso.nome,
    categoriaLabel(recurso.categoria),
    recurso.localizacao ?? "",
    recurso.contactoTelefonico,
  ].some((value) => value.toLocaleLowerCase("pt-PT").includes(term));
}

export function ResourceList() {
  const { porContactar, showToast } = useAdmin();
  const recursos = useApi<{ recursos: Recurso[] }>("/api/recursos");
  const [query, setQuery] = useState("");
  const [removing, setRemoving] = useState<Recurso | null>(null);
  const [busy, setBusy] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const all = recursos.data?.recursos ?? [];
  const visible = all.filter((recurso) => matches(recurso, query));

  async function remove() {
    if (!removing) return;
    setBusy(true);
    setRemoveError(null);
    try {
      await api(`/api/recursos/${removing.id}`, { method: "DELETE" });
      setRemoving(null);
      recursos.refresh();
      showToast({
        title: "Recurso removido",
        description: "O recurso foi removido do diretório.",
      });
    } catch (error) {
      setRemoveError((error as ApiError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-stack admin-stack form-container">
      <PageHeader
        title="Recursos do diretório"
        description="Gere os serviços e associações visíveis para os cuidadores."
      />
      {!!porContactar && (
        <section className="banner warning" aria-label="Cuidadores em risco">
          <div className="banner-row">
            <Asset name="imgIconeAlertaAviso" />
            <div className="banner-text">
              <strong>
                {pluralCuidadores(porContactar)} em risco por contactar
              </strong>
              <p>Recomenda-se entrar em contacto o mais brevemente possível.</p>
            </div>
          </div>
          <Link
            href="/admin/cuidadores-risco"
            className="cta cta-outline cta-sm"
          >
            Ver cuidadores em risco
          </Link>
        </section>
      )}
      <label className="search-field">
        <span aria-hidden="true" className="search-glyph">
          ⌕
        </span>
        <span className="sr-only">Pesquisar recursos</span>
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Pesquisar recursos"
        />
      </label>
      {recursos.loading ? (
        <DataState state="loading" />
      ) : recursos.error ? (
        <DataState
          state="error"
          description={recursos.error.message}
          onRetry={recursos.refresh}
        />
      ) : visible.length ? (
        <ul className="admin-list">
          {visible.map((recurso) => (
            <li key={recurso.id} className="admin-card">
              <div className="admin-card-text">
                <h2>{recurso.nome}</h2>
                <p>{categoriaLabel(recurso.categoria)}</p>
              </div>
              <div className="admin-card-actions">
                <Link
                  href={`/admin/recursos/${recurso.id}/editar`}
                  className="cta cta-outline cta-xs"
                  aria-label={`Editar ${recurso.nome}`}
                >
                  Editar
                </Link>
                <Button
                  className="cta cta-danger-outline cta-xs"
                  aria-label={`Remover ${recurso.nome}`}
                  onClick={() => {
                    setRemoveError(null);
                    setRemoving(recurso);
                  }}
                >
                  Remover
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : all.length ? (
        <DataState
          state="empty"
          title="Nenhum recurso encontrado"
          description="Experimenta outra pesquisa."
        >
          <Button className="cta cta-outline" onClick={() => setQuery("")}>
            Limpar pesquisa
          </Button>
        </DataState>
      ) : (
        <DataState
          state="empty"
          title="O diretório está vazio"
          description="Adiciona o primeiro recurso de apoio para os cuidadores."
        />
      )}
      {!recursos.loading && !recursos.error && (
        <Link href="/admin/recursos/novo" className="cta cta-outline cta-md">
          + Novo recurso
        </Link>
      )}
      <ConfirmDialog
        open={!!removing}
        title="Remover recurso?"
        description="O recurso deixa de aparecer no diretório dos cuidadores. Esta ação não pode ser anulada."
        confirmLabel="Remover"
        busy={busy}
        error={removeError}
        onConfirm={remove}
        onCancel={() => setRemoving(null)}
      />
    </div>
  );
}
