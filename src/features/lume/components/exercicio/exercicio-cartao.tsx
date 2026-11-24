"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  duracaoEmMinutos,
  type ExercicioChat,
} from "@/lib/lume/exercicios";
import { MicropausaFeedback } from "../micropausa_feedback";
import { ExercicioGuiado, ROTULO_TIPO } from "./exercicio-guiado";

interface ExercicioCartaoProps {
  exercicio: ExercicioChat;
  conversaId?: string;
  /** A mensagem do Lume que a avaliação deixou na conversa (para o chat a mostrar). */
  onFeedback?: (mensagemAssistente: unknown) => void;
}

/**
 * O exercício dentro do chat: um cartão com «Começar» que abre o exercício guiado num painel e,
 * no fim, a avaliação. Os passos em texto continuam disponíveis como alternativa.
 */
export function ExercicioCartao({
  exercicio,
  conversaId,
  onFeedback,
}: ExercicioCartaoProps) {
  const [aberto, setAberto] = useState(false);
  const [fase, setFase] = useState<"exercicio" | "avaliacao">("exercicio");
  // Remonta o exercício a cada abertura, para recomeçar do início.
  const [sessao, setSessao] = useState(0);

  function abrir() {
    setFase("exercicio");
    setSessao((s) => s + 1);
    setAberto(true);
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl bg-background p-4 text-foreground">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {ROTULO_TIPO[exercicio.tipo]} · {exercicio.duracao}
        </p>
        <p className="font-semibold">{exercicio.titulo}</p>
      </div>

      <button
        type="button"
        onClick={abrir}
        className="min-h-12 w-full rounded-xl bg-[#477C98] px-4 py-3 font-semibold
                   text-white transition-colors hover:bg-[#304B5A]"
      >
        Começar
      </button>

      <details className="text-sm">
        <summary className="cursor-pointer py-1 font-medium">
          Ver os passos em texto
        </summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          {exercicio.passos.map((p) => (
            <li key={p.texto}>{p.texto}</li>
          ))}
        </ol>
      </details>

      <Sheet open={aberto} onOpenChange={setAberto}>
        <SheetContent
          side="bottom"
          className="max-h-[92dvh] overflow-y-auto p-4 sm:mx-auto sm:max-w-lg"
        >
          <SheetTitle className="sr-only">{exercicio.titulo}</SheetTitle>
          <SheetDescription className="sr-only">
            Exercício guiado. Podes parar a qualquer momento.
          </SheetDescription>

          {fase === "exercicio" ? (
            <ExercicioGuiado
              key={sessao}
              exercicio={exercicio}
              onConcluir={() => setFase("avaliacao")}
              onSair={() => setAberto(false)}
            />
          ) : (
            <MicropausaFeedback
              key={sessao}
              variante="compacta"
              conversaId={conversaId}
              titulo={exercicio.titulo}
              duracaoMinutos={duracaoEmMinutos(exercicio)}
              instrucoes={exercicio.passos.map((p) => p.texto).join(" ")}
              onConcluir={(resultado) => {
                setAberto(false);
                onFeedback?.(resultado.mensagemAssistente);
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
