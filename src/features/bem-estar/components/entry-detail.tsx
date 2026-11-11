"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ActionLink,
  DataState,
  PageHeader,
  Panel,
} from "@/components/data-display/primitives";
import { Button } from "@/components/ui/button";
import { useWellbeing } from "../hooks/use-wellbeing";
import { formatDate } from "../selectors";
import { MoodEntryDetails } from "./mood-entry";
import { DataBoundary } from "./data-boundary";
import { CircleCheck } from "lucide-react";
export function EntryDetail({ id }: { id: string }) {
  const { entries, deleteEntry } = useWellbeing(),
    search = useSearchParams();
  const entry = entries.find((e) => e.id === id);
  const [confirming, setConfirming] = useState(false),
    [deleted, setDeleted] = useState(false),
    [error, setError] = useState<string | null>(null),
    [pending, setPending] = useState(false);
  const heading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, [confirming, deleted, error]);
  async function remove() {
    if (pending) return;
    setPending(true);
    setError(null);
    const result = await deleteEntry(id);
    if (result.ok) {
      setDeleted(true);
    } else setError(result.error.message);
    setPending(false);
  }
  const history = `/bem-estar/historico?${search}`;
  return (
    <DataBoundary>
      <div className="form-container page-stack">
        <div ref={heading} tabIndex={-1} className="outline-none">
          <PageHeader
            title={
              deleted
                ? "Registo apagado"
                : error
                  ? "Não foi possível apagar"
                  : confirming
                    ? "Apagar este registo?"
                    : "O teu registo"
            }
            description={
              deleted
                ? "A eliminação foi concluída com sucesso."
                : confirming
                  ? "Confirma os dados antes de eliminar permanentemente."
                  : entry
                    ? formatDate(entry.recordedAt, {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : undefined
            }
          />
        </div>
        {deleted ? (
          <>
            <p className="notice success" role="status">
              <CircleCheck className="ui-icon" aria-hidden="true" />
              Eliminação concluída. O registo foi removido.
            </p>
            <Panel>
              <h2>E agora?</h2>
              <p className="quiet">
                Os restantes registos continuam disponíveis no histórico. Podes
                continuar ao teu ritmo.
              </p>
            </Panel>
            <ActionLink href={history}>Voltar ao histórico</ActionLink>
            <ActionLink href="/bem-estar/registar" secondary>
              Novo registo
            </ActionLink>
          </>
        ) : error ? (
          <>
            <p className="notice error" role="alert">
              {error}
            </p>
            <Panel>
              <h2>O teu registo está guardado</h2>
              <p className="quiet">
                A operação não foi concluída. Podes tentar novamente.
              </p>
            </Panel>
            <Button
              disabled={pending}
              onClick={() => {
                void remove();
              }}
            >
              {pending ? "A apagar…" : "Tentar novamente"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setError(null);
                setConfirming(false);
              }}
            >
              Voltar ao registo
            </Button>
          </>
        ) : entry ? (
          <>
            <MoodEntryDetails entry={entry} />
            {confirming ? (
              <>
                <p className="notice error">
                  Eliminação irreversível: depois de confirmares, este registo
                  não poderá ser recuperado.
                </p>
                <Button
                  variant="outline"
                  disabled={pending}
                  onClick={() => setConfirming(false)}
                >
                  Manter registo
                </Button>
                <Button
                  variant="destructive"
                  disabled={pending}
                  onClick={() => {
                    void remove();
                  }}
                >
                  {pending ? "A apagar…" : "Sim, apagar registo"}
                </Button>
              </>
            ) : (
              <>
                <ActionLink href={history} secondary>
                  Voltar aos registos
                </ActionLink>
                <Button
                  variant="destructive"
                  onClick={() => setConfirming(true)}
                >
                  Apagar registo
                </Button>
              </>
            )}
          </>
        ) : (
          <DataState
            state="empty"
            title="Registo indisponível"
            description="Este registo não existe ou já foi apagado."
          >
            <ActionLink href={history}>Voltar ao histórico</ActionLink>
          </DataState>
        )}
      </div>
    </DataBoundary>
  );
}
