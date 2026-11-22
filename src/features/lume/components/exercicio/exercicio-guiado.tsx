"use client";

import type { ExercicioChat, TipoExercicio } from "@/lib/lume/exercicios";
import { ExercicioCompromisso } from "./exercicio-compromisso";
import { ExercicioPassos } from "./exercicio-passos";
import { ExercicioRitmo } from "./exercicio-ritmo";

export const ROTULO_TIPO: Record<TipoExercicio, string> = {
  ritmo: "Respiração guiada",
  passos: "Passo a passo",
  compromisso: "Planear",
};

interface ExercicioGuiadoProps {
  exercicio: ExercicioChat;
  /** Chamado quando o exercício termina (ou é terminado antes do fim, no tipo ritmo). */
  onConcluir: () => void;
  /** Mostra «Sair do exercício» e trata do que acontece ao sair. */
  onSair?: () => void;
}

/**
 * Componente reutilizável para qualquer exercício da biblioteca: escolhe a variante pelo tipo
 * (ritmo, passos ou compromisso). Não sabe nada do chat, por isso serve também numa página.
 */
export function ExercicioGuiado({
  exercicio,
  onConcluir,
  onSair,
}: ExercicioGuiadoProps) {
  const corpo =
    exercicio.tipo === "ritmo" && exercicio.ritmo ? (
      <ExercicioRitmo ritmo={exercicio.ritmo} onConcluir={onConcluir} />
    ) : exercicio.tipo === "compromisso" && exercicio.compromisso ? (
      <ExercicioCompromisso exercicio={exercicio} onConcluir={onConcluir} />
    ) : (
      <ExercicioPassos passos={exercicio.passos} onConcluir={onConcluir} />
    );

  return (
    <div className="mx-auto w-full max-w-lg space-y-6 py-2">
      <div className="space-y-1 text-center">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {ROTULO_TIPO[exercicio.tipo]} · {exercicio.duracao}
        </p>
        <h2 className="text-2xl font-bold">{exercicio.titulo}</h2>
      </div>

      {corpo}

      <div className="space-y-2 text-center">
        {onSair && (
          <button
            type="button"
            onClick={onSair}
            className="min-h-12 px-4 text-sm font-medium underline"
          >
            Sair do exercício
          </button>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          Podes parar a qualquer momento. Este exercício não substitui acompanhamento profissional.
        </p>
      </div>
    </div>
  );
}
