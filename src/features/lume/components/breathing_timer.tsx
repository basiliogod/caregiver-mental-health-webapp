
"use client";

import { useEffect, useState } from "react";

const DURACAO_TOTAL = 120;
const DURACAO_CICLO = 10;

interface BreathingTimerProps {
  onFinish: () => void;
}

export function BreathingTimer({
  onFinish,
}: BreathingTimerProps) {
  const [segundos, setSegundos] = useState(DURACAO_TOTAL);
  const [ativo, setAtivo] = useState(false);

  useEffect(() => {
    if (!ativo || segundos === 0) {
      return;
    }

    const intervalo = setInterval(() => {
      setSegundos((anterior) =>
        Math.max(0, anterior - 1)
      );
    }, 1000);

    return () => clearInterval(intervalo);
  }, [ativo, segundos]);

  const decorrido = DURACAO_TOTAL - segundos;
  const progresso = (decorrido / DURACAO_TOTAL) * 100;

  const minutos = Math.floor(segundos / 60);
  const segundosRestantes = segundos % 60;

  const tempoFormatado = `${String(minutos).padStart(
    2,
    "0"
  )}:${String(segundosRestantes).padStart(2, "0")}`;

  const fase = decorrido % DURACAO_CICLO;
  const aInspirar = fase < 4;

  const faseRespiracao =
    segundos === 0
      ? "Exercício concluído!"
      : !ativo
        ? decorrido === 0
          ? "Prepara-te para respirar"
          : "Exercício em pausa"
        : aInspirar
          ? "Inspira suavemente"
          : "Expira devagar";

  const escala =
    fase < 4
      ? 0.88 + (fase / 4) * 0.18
      : 1.06 - ((fase - 4) / 6) * 0.18;

  return (
    <div className="mx-auto w-full max-w-lg space-y-8 py-4">
      <div className="space-y-3 text-center">
        <div
          className="mx-auto flex h-14 w-14
                     items-center justify-center
                     rounded-2xl bg-[#B5D3E0]
                     text-2xl text-[#304B5A]"
          aria-hidden="true"
        >
          ♡
        </div>

        <h2 className="text-2xl font-bold text-foreground">
          Um momento para ti
        </h2>

        <p className="text-sm leading-relaxed text-muted-foreground">
          Durante dois minutos, concentra-te na tua respiração.
          Inspira durante 4 segundos e expira durante 6 segundos.
        </p>
      </div>

      <div className="flex min-h-72 items-center justify-center py-4">
        <div
          className="flex h-64 w-64 items-center
                     justify-center rounded-full
                     border border-[#477C98]/20
                     bg-[#B5D3E0]/20"
        >
          <div
            className="flex h-52 w-52 flex-col
                       items-center justify-center
                       rounded-full border-4
                       border-[#477C98]/50
                       bg-[#B5D3E0] text-[#304B5A]
                       shadow-lg transition-transform
                       duration-1000 ease-linear
                       motion-reduce:transition-none"
            style={{
              transform: `scale(${escala})`,
            }}
          >
            <span className="px-3 text-center text-sm font-semibold">
              {faseRespiracao}
            </span>

            <span className="mt-3 text-4xl font-bold tabular-nums">
              {tempoFormatado}
            </span>

            <span className="mt-2 text-xs font-medium">
              {Math.round(progresso)}% concluído
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">
            Progresso da micropausa
          </span>

          <span className="tabular-nums text-muted-foreground">
            {Math.round(progresso)}%
          </span>
        </div>

        <div
          className="h-3 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progresso)}
          aria-label="Progresso da micropausa"
        >
          <div
            className="h-full rounded-full bg-[#477C98]
                       transition-all duration-300"
            style={{
              width: `${progresso}%`,
            }}
          />
        </div>

        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Início</span>
          <span>30 s</span>
          <span>60 s</span>
          <span>90 s</span>
          <span>120 s</span>
        </div>
      </div>

      <div className="space-y-3">
        {segundos > 0 ? (
          <button
            type="button"
            onClick={() => setAtivo(!ativo)}
            className="w-full rounded-2xl
                       bg-[#477C98] px-5 py-4
                       font-semibold text-white
                       transition-colors hover:bg-[#304B5A]"
          >
            {ativo
              ? "Pausar exercício"
              : segundos === DURACAO_TOTAL
                ? "Iniciar respiração"
                : "Retomar exercício"}
          </button>
        ) : (
          <p
            role="status"
            className="text-center font-semibold text-[#477C98]"
          >
            Concluíste a tua micropausa!
          </p>
        )}

        <button
          type="button"
          onClick={onFinish}
          className="w-full rounded-2xl
                     border border-[#477C98]/40
                     px-5 py-4 font-medium
                     transition-colors hover:bg-muted"
        >
          {segundos === 0
            ? "Continuar para avaliação"
            : "Terminar micropausa"}
        </button>
      </div>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        Podes interromper o exercício a qualquer momento.
        Esta ferramenta não substitui acompanhamento profissional.
      </p>
    </div>
  );
}
