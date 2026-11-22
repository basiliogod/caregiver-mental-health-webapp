"use client";

import { useEffect, useState } from "react";

/** «mm:ss». */
export function formatarTempo(segundos: number): string {
  const minutos = Math.floor(segundos / 60);
  return `${String(minutos).padStart(2, "0")}:${String(segundos % 60).padStart(2, "0")}`;
}

/**
 * Contagem decrescente com pausa, usada pelo guia de respiração e pelos passos cronometrados.
 * Para outra duração, remonta o componente (por exemplo, com `key`).
 */
export function useTemporizador(duracao: number) {
  const [segundos, setSegundos] = useState(duracao);
  const [ativo, setAtivo] = useState(false);

  useEffect(() => {
    if (!ativo || segundos === 0) {
      return;
    }

    const intervalo = setInterval(() => {
      setSegundos((anterior) => Math.max(0, anterior - 1));
    }, 1000);

    return () => clearInterval(intervalo);
  }, [ativo, segundos]);

  const decorrido = duracao - segundos;

  return {
    segundos,
    ativo,
    decorrido,
    progresso: duracao > 0 ? (decorrido / duracao) * 100 : 100,
    concluido: segundos === 0,
    alternar: () => setAtivo((a) => !a),
    reiniciar: () => {
      setSegundos(duracao);
      setAtivo(false);
    },
  };
}
