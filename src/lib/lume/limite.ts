// Limite de mensagens por conta (a demonstração tem quotas gratuitas limitadas).
// shortcut: contadores em memória, por processo; voltam a zero ao reiniciar e não são
// partilhados entre instâncias. Passar para a base de dados se houver várias instâncias.

export interface Limites {
  porMinuto: number;
  porDia: number;
}

export type ResultadoLimite =
  | { permitido: true }
  | { permitido: false; motivo: "minuto" | "dia" };

const MINUTO = 60_000;
const DIA = 24 * 60 * MINUTO;

export function criarLimitador({ porMinuto, porDia }: Limites) {
  const registos = new Map<string, number[]>();

  return {
    /** Regista o pedido se ainda houver margem; `agora` é injetável para testes. */
    verificar(chave: string, agora: number = Date.now()): ResultadoLimite {
      const lista = (registos.get(chave) ?? []).filter((t) => agora - t < DIA);

      if (lista.length >= porDia) {
        registos.set(chave, lista);
        return { permitido: false, motivo: "dia" };
      }
      if (lista.filter((t) => agora - t < MINUTO).length >= porMinuto) {
        registos.set(chave, lista);
        return { permitido: false, motivo: "minuto" };
      }

      lista.push(agora);
      registos.set(chave, lista);
      return { permitido: true };
    },
  };
}
