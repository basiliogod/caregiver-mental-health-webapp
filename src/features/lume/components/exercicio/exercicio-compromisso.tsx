"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import type { ExercicioChat } from "@/lib/lume/exercicios";
import { ExercicioPassos } from "./exercicio-passos";

interface ExercicioCompromissoProps {
  exercicio: ExercicioChat;
  onConcluir: () => void;
}

type Fase = "passos" | "plano" | "resumo";

/**
 * Exercício de compromisso: passos guiados e, no fim, escolher um momento. O resumo fica só no
 * ecrã: não se guarda nada (a página de Lembretes ainda não existe).
 */
export function ExercicioCompromisso({
  exercicio,
  onConcluir,
}: ExercicioCompromissoProps) {
  const compromisso = exercicio.compromisso;
  const [fase, setFase] = useState<Fase>("passos");
  const [momento, setMomento] = useState("");
  const [tarefa, setTarefa] = useState("");
  const [atividade, setAtividade] = useState("");

  if (!compromisso) return null;

  if (fase === "passos") {
    return (
      <ExercicioPassos
        passos={exercicio.passos}
        rotuloConcluir="Escolher o meu momento"
        onConcluir={() => setFase("plano")}
      />
    );
  }

  if (fase === "plano") {
    return (
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (momento.trim()) setFase("resumo");
        }}
      >
        <fieldset className="space-y-3">
          <legend className="text-lg font-semibold">{compromisso.pergunta}</legend>

          <div className="flex flex-wrap gap-2">
            {compromisso.sugestoes.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={momento === s}
                onClick={() => setMomento(s)}
                className={`min-h-12 rounded-xl border px-4 text-sm font-medium transition-colors
                            hover:bg-muted ${
                              momento === s
                                ? "border-[#477C98] bg-[#477C98]/15"
                                : "border-border"
                            }`}
              >
                {s}
              </button>
            ))}
          </div>

          <label className="block space-y-1 text-sm">
            <span className="font-medium">Ou escreve outro momento</span>
            <Input
              value={momento}
              maxLength={80}
              onChange={(e) => setMomento(e.target.value)}
              placeholder="Por exemplo, amanhã às 15h"
              className="h-12"
            />
          </label>
        </fieldset>

        <label className="block space-y-1 text-sm">
          <span className="font-medium">O que pode esperar? (opcional)</span>
          <Input
            value={tarefa}
            maxLength={80}
            onChange={(e) => setTarefa(e.target.value)}
            className="h-12"
          />
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-medium">O que vais fazer nesses 10 minutos? (opcional)</span>
          <Input
            value={atividade}
            maxLength={80}
            onChange={(e) => setAtividade(e.target.value)}
            placeholder="Um chá, ouvir música, estar à janela"
            className="h-12"
          />
        </label>

        <button
          type="submit"
          disabled={momento.trim() === ""}
          className="min-h-12 w-full rounded-2xl bg-[#477C98] px-5 py-4 font-semibold
                     text-white transition-colors hover:bg-[#304B5A] disabled:opacity-40"
        >
          Ver o meu compromisso
        </button>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <div
        role="status"
        className="space-y-2 rounded-2xl border border-[#477C98]/30 bg-[#477C98]/10 p-5"
      >
        <h3 className="text-lg font-semibold">O teu respiro de 10 minutos</h3>
        <p>
          <strong>Quando:</strong> {momento.trim()}
        </p>
        {tarefa.trim() && (
          <p>
            <strong>Pode esperar:</strong> {tarefa.trim()}
          </p>
        )}
        {atividade.trim() && (
          <p>
            <strong>Vais fazer:</strong> {atividade.trim()}
          </p>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Este resumo não fica guardado. Se quiseres, anota-o ou tira uma captura de ecrã.
      </p>

      <button
        type="button"
        onClick={onConcluir}
        className="min-h-12 w-full rounded-2xl bg-[#477C98] px-5 py-4 font-semibold
                   text-white transition-colors hover:bg-[#304B5A]"
      >
        Concluir exercício
      </button>
    </div>
  );
}
