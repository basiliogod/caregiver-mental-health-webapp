
"use client";

import { RITMO_4_6, calcularFaseRitmo, escalaDoGuia } from "@/lib/lume/ritmo";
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
    <div className="mx-auto w-full max-w-lg space-y-4">
      <div className="space-y-1 text-center">
        <h2 className="text-xl font-bold text-foreground">
          Um momento para ti
        </h2>

        <p className="text-sm text-muted-foreground">
          Inspira 4 s, expira 6 s durante dois minutos.
        </p>
      </div>

      <CirculoRitmo
        escala={escalaDoGuia(decorrido, RITMO_4_6.fases, ativo && segundos > 0)}
        rotulo={faseRespiracao}
        tempo={formatarTempo(segundos)}
        legenda={`${Math.round(progresso)}% concluído`}
      />

      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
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

      <div className="space-y-2">
        {segundos > 0 ? (
          <button
            type="button"
            onClick={temporizador.alternar}
            className="w-full rounded-2xl
                       bg-[#477C98] px-5 py-3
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
                     px-5 py-3 font-medium
                     transition-colors hover:bg-muted"
        >
          {segundos === 0
            ? "Continuar para avaliação"
            : "Terminar micropausa"}
        </button>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Podes parar quando quiseres. Não substitui acompanhamento profissional.
      </p>
    </div>
  );
}
