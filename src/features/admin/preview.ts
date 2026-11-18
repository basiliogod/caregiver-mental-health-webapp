/**
 * Modo de pré-visualização do painel: sem login e sem base de dados.
 * Ativo só fora de produção e com NEXT_PUBLIC_ADMIN_PREVIEW=true.
 */
export const ADMIN_PREVIEW =
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_ADMIN_PREVIEW === "true";
