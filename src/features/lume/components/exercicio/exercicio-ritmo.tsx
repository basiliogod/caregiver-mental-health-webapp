"use client";

import {
  calcularFaseRitmo,
  duracaoCiclo,
  escalaDoGuia,
  duracaoRitmo,
  type RitmoConfig,
} from "@/lib/lume/ritmo";
import { CirculoRitmo } from "./circulo-ritmo";
import { formatarTempo, useTemporizador } from "./use-temporizador";

interface ExercicioRitmoProps {
  ritmo: RitmoConfig;
  onConcluir: () => void;
}

/** Exercício cronometrado: um guia que marca o tempo, por fases e ciclos. */
export function ExercicioRitmo({ ritmo, onConcluir }: ExercicioRitmoProps) {
  const total = duracaoRitmo(ritmo);
  const temporizador = useTemporizador(total);
  const { segundos, ativo, decorrido, progresso, concluido } = temporizador;

  const ciclo = Math.min(
    ritmo.ciclos,
    Math.floor(decorrido / duracaoCiclo(ritmo.fases)) + 1,
  );
  const fase = calcularFaseRitmo(decorrido, ritmo.fases);

  const rotulo = concluido
    ? "Exercício concluído!"
    : !ativo
      ? decorrido === 0
        ? "Prepara-te para respirar"
        : "Exercício em pausa"
      : fase.rotulo;

  // Anuncia só mudanças de estado e de ciclo, não cada fase (seria constante para quem ouve).
  const anuncio = concluido
    ? "Exercício concluído."
    : !ativo
      ? decorrido === 0
        ? "Pronto para começar."
        : "Em pausa."
      : `Ciclo ${ciclo} de ${ritmo.ciclos}.`;

  return (
    <div className="space-y-6">
      <CirculoRitmo
        compacto
        escala={escalaDoGuia(decorrido, ritmo.fases, ativo && !concluido)}
        rotulo={rotulo}
        tempo={formatarTempo(segundos)}
        legenda={`Ciclo ${ciclo} de ${ritmo.ciclos}`}
      />

      <p role="status" className="sr-only">
        {anuncio}
      </p>

      <div
        className="h-3 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progresso)}
        aria-label="Progresso do exercício"
      >
        <div
          className="h-full rounded-full bg-[#477C98] transition-all duration-300"
          style={{ width: `${progresso}%` }}
        />
      </div>

      {concluido ? (
        <button
          type="button"
          onClick={onConcluir}
          className="min-h-12 w-full rounded-2xl bg-[#477C98] px-5 py-4
                     font-semibold text-white transition-colors hover:bg-[#304B5A]"
        >
          Concluir exercício
        </button>
      ) : (
        <div className="space-y-3">
          <button
            type="button"
            onClick={temporizador.alternar}
            className="min-h-12 w-full rounded-2xl bg-[#477C98] px-5 py-4
                       font-semibold text-white transition-colors hover:bg-[#304B5A]"
          >
            {ativo
              ? "Pausar"
              : decorrido === 0
                ? "Iniciar respiração"
                : "Retomar"}
          </button>

          {decorrido > 0 && (
            <button
              type="button"
              onClick={onConcluir}
              className="min-h-12 w-full rounded-2xl border border-[#477C98]/40
                         px-5 py-4 font-medium transition-colors hover:bg-muted"
            >
              Terminar agora
            </button>
          )}
        </div>
      )}
    </div>
  );
}
