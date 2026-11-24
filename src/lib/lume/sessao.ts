// Uma conversa do Lume termina por inatividade: não há timer, o servidor verifica ao tocar nela.
export const INATIVIDADE_MS = 30 * 60_000;

/** `ultimaAtividade` = data da última mensagem (ou o início da conversa, se não houver). */
export function conversaExpirada(ultimaAtividade: Date, agora: number = Date.now()): boolean {
  return agora - ultimaAtividade.getTime() > INATIVIDADE_MS;
}
