// Contexto de conversas longas: janela das últimas mensagens mais um resumo factual do que
// ficou para trás. O resumo é produzido pelo modelo na mesma chamada que a resposta.

export const JANELA = 8;
export const LIMIAR_RESUMO = 4;
export const MAX_RESUMO = 2000;

export interface ContextoPreparado<T> {
  /** Mensagens a enviar ao modelo (no máximo JANELA + LIMIAR - 1). */
  historico: T[];
  /** Mensagens que o resumo ainda não cobre e devem ser resumidas nesta chamada. */
  paraResumir: T[];
  /** Novo valor de `resumoAte` se o resumo for atualizado com sucesso; null se não houver atualização. */
  novoResumoAte: number | null;
}

/**
 * Decide o que enviar. `mensagens` são as anteriores à atual, por ordem; `resumoAte` é quantas
 * já estão cobertas pelo resumo. Nenhuma mensagem fica sem estar no histórico ou no resumo.
 */
export function prepararContexto<T>(
  mensagens: T[],
  resumoAte: number,
): ContextoPreparado<T> {
  const n = mensagens.length;
  if (n <= JANELA) {
    return { historico: mensagens, paraResumir: [], novoResumoAte: null };
  }

  const fora = n - JANELA;
  const cobertas = Math.min(Math.max(resumoAte, 0), fora);
  if (fora - cobertas < LIMIAR_RESUMO) {
    return { historico: mensagens.slice(cobertas), paraResumir: [], novoResumoAte: null };
  }
  return {
    historico: mensagens.slice(fora),
    paraResumir: mensagens.slice(cobertas, fora),
    novoResumoAte: fora,
  };
}

/** Resumo válido: texto não vazio, truncado ao limite. */
export function validarResumo(resumo: unknown): string | null {
  if (typeof resumo !== "string") return null;
  const t = resumo.trim();
  return t.length === 0 ? null : t.slice(0, MAX_RESUMO);
}
