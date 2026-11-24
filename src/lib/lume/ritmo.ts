// Lógica pura do guia de respiração, partilhada pelo temporizador da micropausa e pelos
// exercícios de ritmo do chat. Sem React: testável e idêntica nos dois sítios.

export interface FaseRitmo {
  rotulo: string;
  segundos: number;
}

export interface RitmoConfig {
  fases: FaseRitmo[];
  ciclos: number;
}

/** Inspirar 4 s e expirar 6 s (o ritmo do temporizador de micropausa). */
export const RITMO_4_6: RitmoConfig = {
  fases: [
    { rotulo: "Inspira suavemente", segundos: 4 },
    { rotulo: "Expira devagar", segundos: 6 },
  ],
  ciclos: 5,
};

const ESCALA_MIN = 0.88;
const ESCALA_MAX = 1.06;

export const duracaoCiclo = (fases: FaseRitmo[]): number =>
  fases.reduce((soma, f) => soma + f.segundos, 0);

export const duracaoRitmo = (r: RitmoConfig): number =>
  duracaoCiclo(r.fases) * r.ciclos;

/**
 * Fase e escala do círculo ao fim de `decorrido` segundos. A primeira fase cresce (de mínimo a
 * máximo), a última diminui e as do meio mantêm o máximo. Com 4 s + 6 s dá a mesma escala que o
 * temporizador sempre teve.
 */
export function calcularFaseRitmo(
  decorrido: number,
  fases: FaseRitmo[],
): { indice: number; rotulo: string; escala: number } {
  const ciclo = duracaoCiclo(fases);
  const posicao = ciclo > 0 ? Math.max(0, decorrido) % ciclo : 0;

  let inicio = 0;
  for (let indice = 0; indice < fases.length; indice++) {
    const fase = fases[indice];
    if (posicao < inicio + fase.segundos) {
      const p = (posicao - inicio) / fase.segundos;
      const escala =
        indice === 0
          ? ESCALA_MIN + p * (ESCALA_MAX - ESCALA_MIN)
          : indice === fases.length - 1
            ? ESCALA_MAX - p * (ESCALA_MAX - ESCALA_MIN)
            : ESCALA_MAX;
      return { indice, rotulo: fase.rotulo, escala };
    }
    inicio += fase.segundos;
  }
  const ultima = fases.length - 1;
  return { indice: ultima, rotulo: fases[ultima]?.rotulo ?? "", escala: ESCALA_MIN };
}

/**
 * Escala a aplicar ao círculo durante o segundo `decorrido`. A transição CSS demora 1 s, por isso
 * o alvo é a escala do fim desse segundo; assim o círculo cresce na inspiração e diminui na
 * expiração em sincronia com o rótulo. Em pausa ou antes de começar, mantém a escala atual.
 */
export function escalaDoGuia(
  decorrido: number,
  fases: FaseRitmo[],
  emMovimento: boolean,
): number {
  return calcularFaseRitmo(emMovimento ? decorrido + 1 : decorrido, fases).escala;
}
