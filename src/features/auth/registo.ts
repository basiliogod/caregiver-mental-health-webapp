/** Regras do M0_Criar conta, partilhadas pelo formulário e pelos testes. */

export const MIN_PALAVRA_PASSE = 8;

export interface DadosRegisto {
  email: string;
  palavraPasse: string;
  confirmacao: string;
  consentimento: boolean;
}

export type CampoRegisto = keyof DadosRegisto;
export type ErrosRegisto = Partial<Record<CampoRegisto, string>>;

/** Ordem dos campos no ecrã, para levar o foco ao primeiro com erro. */
export const ORDEM_CAMPOS: readonly CampoRegisto[] = [
  "email",
  "palavraPasse",
  "confirmacao",
  "consentimento",
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarRegisto(d: DadosRegisto): ErrosRegisto {
  const erros: ErrosRegisto = {};
  const email = d.email.trim();
  if (!email) erros.email = "Indica o teu email.";
  else if (!EMAIL.test(email)) erros.email = "Indica um email válido, por exemplo nome@email.com.";
  if (d.palavraPasse.length < MIN_PALAVRA_PASSE)
    erros.palavraPasse = `A palavra-passe tem de ter pelo menos ${MIN_PALAVRA_PASSE} caracteres.`;
  if (!d.confirmacao) erros.confirmacao = "Repete a palavra-passe.";
  else if (d.confirmacao !== d.palavraPasse)
    erros.confirmacao = "As palavras-passe não coincidem.";
  if (!d.consentimento)
    erros.consentimento = "Para criar a conta, tens de aceitar como os teus dados são usados.";
  return erros;
}
