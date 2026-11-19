"use client";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { deleteEntryAction } from "../actions";
import { ActionLink, PageHeader, Panel } from "@/components/data-display/primitives";
import { Button } from "@/components/ui/button";
import type { EntryView } from "../types";

export function EntryDetail({ entry, history, children }: {
  entry: Pick<EntryView, "id" | "dateTimeLabel">;
  history: string;
  children: ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLDivElement>(null);
  useEffect(() => { heading.current?.focus(); }, [confirming, error]);
  function remove() {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await deleteEntryAction(entry.id, history.split("?")[1] ?? "");
        if (!result.ok) setError(result.error.message);
      } catch { setError("Não foi possível contactar o servidor. Tenta novamente."); }
    });
  }
  return <div className="form-container page-stack">
    <div ref={heading} tabIndex={-1} className="outline-none">
      <PageHeader title={error ? "Não foi possível apagar" : confirming ? "Apagar este registo?" : "O teu registo"} description={confirming ? "Confirma os dados antes de eliminar permanentemente." : entry.dateTimeLabel} />
    </div>
    {children}
    {error && <><p className="notice error" role="alert">{error}</p><Panel><h2>O teu registo está guardado</h2><p className="quiet">A operação não foi concluída. Podes tentar novamente.</p></Panel></>}
    {confirming ? <>
      <p className="notice error">Eliminação irreversível: depois de confirmares, este registo não poderá ser recuperado.</p>
      <Button variant="outline" disabled={pending} onClick={() => { setConfirming(false); setError(null); }}>Manter registo</Button>
      <Button variant="destructive" disabled={pending} onClick={remove}>{pending ? "A apagar…" : error ? "Tentar novamente" : "Sim, apagar registo"}</Button>
    </> : <><ActionLink href={history} secondary>Voltar aos registos</ActionLink><Button variant="destructive" onClick={() => setConfirming(true)}>Apagar registo</Button></>}
  </div>;
}
