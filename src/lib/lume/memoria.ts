import { normalizar } from "./risco";

// Regras da memória do Lume. Comportamento de software a validar por especialista e pela
// instituição antes de qualquer uso com dados reais. Ver docs/lume/protocolo.md.

export const RETENCAO_DIAS = 90;
export const MAX_MEMORIAS_CONTA = 50;
export const MAX_MEMORIAS_PEDIDO = 12;
export const MAX_TEXTO = 200;
export const MAX_PROPOSTAS_POR_MENSAGEM = 2;
export const VERSAO_INFORMACAO = 1;

export const CATEGORIAS = [
  "PREFERENCIA",
  "RECUSA",
  "ESTRATEGIA_UTIL",
  "ESTRATEGIA_NAO_UTIL",
  "FACTO_PRATICO",
  "ASSUNTO_EM_ABERTO",
] as const;
export type CategoriaMemoriaTipo = (typeof CATEGORIAS)[number];

export interface PropostaMemoria {
  categoria: CategoriaMemoriaTipo;
  texto: string;
}

export interface MemoriaParaContexto {
  categoria: CategoriaMemoriaTipo;
  texto: string;
  pessoaCuidadaId: string | null;
  expiraEm: Date;
  atualizadoEm: Date;
}

export function calcularExpiracao(agora: Date = new Date()): Date {
  return new Date(agora.getTime() + RETENCAO_DIAS * 24 * 60 * 60 * 1000);
}

/** Texto editado ou criado pelo cuidador: 1 a 200 caracteres. */
export function validarTexto(texto: unknown): string | null {
  if (typeof texto !== "string") return null;
  const t = texto.trim();
  return t.length >= 1 && t.length <= MAX_TEXTO ? t : null;
}

// shortcut: lista simples de termos clínicos, não é um filtro clínico validado; reforça a
// regra de nunca guardar diagnósticos, mas o cuidador pode sempre apagar o que aparecer.
const TERMOS_CLINICOS =
  /\b(diagnostic\w*|depress\w*|ansiedade|ansios\w*|perturbac\w*|doenca\w*|demencia|alzheimer|parkinson|cancro|medica\w*|antidepress\w*|psiquiatr\w*|terapia|tratamento)\b/;

/**
 * Valida as propostas do modelo. Só passam factos que o cuidador afirmou: cada proposta tem
 * de trazer uma citação literal da mensagem (já redigida) que o modelo viu.
 */
export function validarPropostas(
  propostas: unknown,
  mensagemExterna: string,
): PropostaMemoria[] {
  if (!Array.isArray(propostas)) return [];
  const mensagem = normalizar(mensagemExterna);
  const vistos = new Set<string>();
  const resultado: PropostaMemoria[] = [];

  for (const p of propostas) {
    if (resultado.length >= MAX_PROPOSTAS_POR_MENSAGEM) break;
    if (!p || typeof p !== "object") continue;
    const { categoria, texto, citacao } = p as Record<string, unknown>;
    if (!CATEGORIAS.includes(categoria as CategoriaMemoriaTipo)) continue;
    const t = validarTexto(texto);
    if (!t || typeof citacao !== "string") continue;
    const c = normalizar(citacao);
    if (c.length < 4 || !mensagem.includes(c)) continue;
    const chave = normalizar(t);
    if (TERMOS_CLINICOS.test(chave) || vistos.has(chave)) continue;
    vistos.add(chave);
    resultado.push({ categoria: categoria as CategoriaMemoriaTipo, texto: t });
  }
  return resultado;
}

/** Memórias válidas e pertinentes ao pedido: gerais mais as da pessoa escolhida, mais recentes primeiro. */
export function selecionarParaContexto<T extends MemoriaParaContexto>(
  memorias: T[],
  pessoaCuidadaId: string | null,
  agora: Date = new Date(),
): T[] {
  return memorias
    .filter(
      (m) =>
        m.expiraEm > agora &&
        (m.pessoaCuidadaId === null || m.pessoaCuidadaId === pessoaCuidadaId),
    )
    .sort((a, b) => b.atualizadoEm.getTime() - a.atualizadoEm.getTime())
    .slice(0, MAX_MEMORIAS_PEDIDO);
}

/** Um assunto em aberto só se retoma na conversa seguinte durante esta janela. */
export const DIAS_ASSUNTO_EM_ABERTO = 7;

/**
 * Texto guardado (já redigido) pronto para a saudação: o marcador da pessoa cuidada passa a
 * nome ou «a pessoa de quem cuidas»; se sobrarem outros marcadores, não se usa.
 */
export function textoParaSaudacao(
  texto: string,
  nomePessoa?: string | null,
): string | null {
  const t = texto
    .replace(/\[pessoa cuidada\]/g, nomePessoa || "a pessoa de quem cuidas")
    .trim();
  return t.length > 0 && !t.includes("[") ? t : null;
}

const RESULTADO_MICROPAUSA = {
  MELHOR: { categoria: "ESTRATEGIA_UTIL", frase: "ajudou" },
  IGUAL: { categoria: "ESTRATEGIA_NAO_UTIL", frase: "não fez diferença" },
  PIOR: { categoria: "ESTRATEGIA_NAO_UTIL", frase: "fez sentir pior" },
} as const;

/** Experiência declarada pelo cuidador numa micropausa, sem interpretação clínica. */
export function memoriaDeMicropausa(
  titulo: string | undefined,
  avaliacao: keyof typeof RESULTADO_MICROPAUSA,
): PropostaMemoria {
  const { categoria, frase } = RESULTADO_MICROPAUSA[avaliacao];
  const nome = (titulo ?? "").replace(/["“”]/g, "").trim().slice(0, 80);
  return {
    categoria,
    texto: nome ? `Micropausa "${nome}": ${frase}` : `Micropausa: ${frase}`,
  };
}
