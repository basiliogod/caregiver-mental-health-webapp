"use client";

import { useState } from "react";
import type { Passo } from "@/lib/lume/exercicios";
import { formatarTempo, useTemporizador } from "./use-temporizador";

interface ExercicioPassosProps {
  passos: Passo[];
  onConcluir: () => void;
  /** Texto do botão do último passo. */
  rotuloConcluir?: string;
}

/** Contagem opcional de um passo: um guia, nunca obriga a esperar. */
function ContagemPasso({ segundos }: { segundos: number }) {
  const t = useTemporizador(segundos);

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
      <span className="text-2xl font-bold tabular-nums" aria-label="Tempo restante">
        {formatarTempo(t.segundos)}
      </span>

      <span className="flex gap-2">
        {t.concluido ? (
          <span role="status" className="text-sm font-semibold text-[#477C98]">
            Tempo concluído
          </span>
        ) : (
          <button
            type="button"
            onClick={t.alternar}
            className="min-h-12 rounded-xl border border-[#477C98]/40 px-4 text-sm
                       font-medium transition-colors hover:bg-muted"
          >
            {t.ativo ? "Pausar" : t.decorrido === 0 ? "Iniciar contagem" : "Retomar"}
          </button>
        )}
        {(t.decorrido > 0 || t.concluido) && (
          <button
            type="button"
            onClick={t.reiniciar}
            className="min-h-12 rounded-xl border border-border px-4 text-sm transition-colors hover:bg-muted"
          >
            Reiniciar
          </button>
        )}
      </span>
    </div>
  );
}

/** Exercício ao ritmo da pessoa: um passo de cada vez, com contagem opcional e avisos sempre visíveis. */
export function ExercicioPassos({
  passos,
  onConcluir,
  rotuloConcluir = "Concluir exercício",
}: ExercicioPassosProps) {
  const avisos = passos.filter((p) => p.aviso);
  const etapas = passos.filter((p) => !p.aviso);
  const [indice, setIndice] = useState(0);

  const passo = etapas[indice];
  if (!passo) return null;

  const ultimo = indice === etapas.length - 1;
  const progresso = ((indice + 1) / etapas.length) * 100;

  return (
    <div className="space-y-5">
      {avisos.map((a) => (
        <div
          key={a.texto}
          role="note"
          className="rounded-xl border border-[#477C98]/40 bg-[#B5D3E0]/30 p-3 text-sm"
        >
          <strong>Atenção:</strong> {a.texto}
        </div>
      ))}

      <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">
          Passo {indice + 1} de {etapas.length}
        </p>
        <div
          className="h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progresso)}
          aria-label="Progresso do exercício"
        >
          <div
            className="h-full rounded-full bg-[#477C98] transition-all duration-300 motion-reduce:transition-none"
            style={{ width: `${progresso}%` }}
          />
        </div>
      </div>

      <div
        aria-live="polite"
        aria-atomic="true"
        className="min-h-28 rounded-2xl border border-border p-5 text-lg leading-relaxed"
      >
        <span className="sr-only">
          Passo {indice + 1} de {etapas.length}:{" "}
        </span>
        {passo.texto}
      </div>

      {passo.segundos ? <ContagemPasso key={indice} segundos={passo.segundos} /> : null}

      <div className="flex gap-3">
        <button
          type="button"
          disabled={indice === 0}
          onClick={() => setIndice((i) => i - 1)}
          className="min-h-12 flex-1 rounded-2xl border border-[#477C98]/40 px-5 py-4
                     font-medium transition-colors hover:bg-muted disabled:opacity-40"
        >
          Anterior
        </button>

        <button
          type="button"
          onClick={ultimo ? onConcluir : () => setIndice((i) => i + 1)}
          className="min-h-12 flex-1 rounded-2xl bg-[#477C98] px-5 py-4 font-semibold
                     text-white transition-colors hover:bg-[#304B5A]"
        >
          {ultimo ? rotuloConcluir : "Seguinte"}
        </button>
      </div>
    </div>
  );
}
