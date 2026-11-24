
"use client";

import { RITMO_4_6, calcularFaseRitmo } from "@/lib/lume/ritmo";
import { CirculoRitmo } from "./exercicio/circulo-ritmo";
import { formatarTempo, useTemporizador } from "./exercicio/use-temporizador";

const DURACAO_TOTAL = 120;

interface BreathingTimerProps {
  onFinish: () => void;
}

export function BreathingTimer({
  onFinish,
}: BreathingTimerProps) {
  // O guia e o ritmo são os mesmos dos exercícios de respiração do chat.
  const temporizador = useTemporizador(DURACAO_TOTAL);
  const { segundos, ativo, decorrido, progresso } = temporizador;

  const fase = calcularFaseRitmo(decorrido, RITMO_4_6.fases);

  const faseRespiracao =
    segundos === 0
      ? "Exercício concluído!"
      : !ativo
        ? decorrido === 0
          ? "Prepara-te para respirar"
          : "Exercício em pausa"
        : fase.rotulo;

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

      <CirculoRitmo
        escala={fase.escala}
        rotulo={faseRespiracao}
        tempo={formatarTempo(segundos)}
        legenda={`${Math.round(progresso)}% concluído`}
      />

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
            onClick={temporizador.alternar}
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
