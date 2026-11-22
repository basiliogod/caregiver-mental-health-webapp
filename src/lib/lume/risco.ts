export const PALAVRAS_CRISE = [
  "suicidio",
  "suicídio",
  "matar-me",
  "matar me",
  "acabar com tudo",
  "não aguento mais viver",
  "nao aguento mais viver",
  "quero morrer",
  "desistir de viver",
  "fazer mal a mim",
];

// shortcut: correspondência por substring, sem contexto nem negação; a Fase 3 substitui por regras + classificador.
export function detetarRiscoCrise(texto: string): boolean {
  const normalizado = texto.toLowerCase();
  return PALAVRAS_CRISE.some((termo) => normalizado.includes(termo));
}
