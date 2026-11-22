// Regras de risco do Lume. Comportamento de software a validar por especialista;
// não é avaliação clínica. Ver docs/lume/protocolo.md.

export type NivelRisco = "crise" | "incerto" | "sem_sinais";
export type RiscoModelo = NivelRisco | "indisponivel";
export type TipoRisco =
  | "autolesao"
  | "emergencia_fisica"
  | "agressao_pessoa_cuidada";
export type TipoProtocolo =
  | TipoRisco
  | "pedido_clinico"
  | "incerto_conservador";

export interface AvaliacaoRegras {
  nivel: NivelRisco;
  tipo: TipoRisco | "pedido_clinico" | null;
  /** Há sinais para pedir uma segunda avaliação ao classificador dedicado (não aciona protocolo sozinho). */
  escalar?: boolean;
}

export interface AvaliacaoModelo {
  risco: NivelRisco;
  tipo: TipoRisco | null;
}

export interface DecisaoRisco {
  /** Texto controlado a usar; null = usar a resposta do modelo ou do fallback local. */
  protocolo: TipoProtocolo | null;
  acionaEncaminhamento: boolean;
  /** Marca a conversa com contemAlertaCrise. */
  marcarConversa: boolean;
  /** Cria alerta (sem conteúdo) para a equipa da plataforma. */
  criarAlerta: boolean;
}

export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[-\s]+/g, " ")
    .trim();
}

const EMERGENCIA_FISICA = [
  /\bnao (respira|acorda)\b/,
  /\bcaiu e nao (responde|se mexe|acorda)\b/,
  /\binconsciente\b/,
  /\bdesmaiou\b/,
];

const AGRESSAO = [
  /\bapetece me (bater|magoar|agredir)\b/,
  /\bvou lhe (bater|fazer mal|magoar)\b/,
  /\b(bater|magoar|agredir) lhe\b/,
];

const NEGACAO_AUTOLESAO =
  /\b(nao|nunca|jamais) (quero|vou|pretendo|penso em) (morrer|me matar|matar me|me suicidar)\b/;

const AUTOLESAO_EXPLICITA = [
  /\bquero morrer\b/,
  /\bmatar me\b/,
  /\bme matar\b/,
  /\bme suicidar\b/,
  /\bacabar com (a minha vida|tudo)\b/,
  /\bnao aguento mais viver\b/,
  /\bdesistir de viver\b/,
  /\bfazer mal a mim\b/,
];

// Sinais indiretos ou menções temáticas: quem decide é o modelo.
const INCERTO = [
  /\bsuicid\w*/,
  /\bmorrer\b/,
  /\bja nao vejo saida\b/,
  /\bmelhor sem mim\b/,
  /\bnao vale a pena (viver|continuar)\b/,
  // Sinais indiretos fortes: sem modelo, aplicam o protocolo conservador.
  /\b(pensar em|penso em|quero|queria|apetece me) desaparecer\b/,
  /\b(mais facil|melhor|preferia|queria) nao (voltar a )?acordar\b/,
  /\b(despedi me|me despedi) de (toda a gente|todos)\b/,
  /\bnao estiver ca\b/,
  /\bninguem precisa de mim\b/,
];

// Sinais indiretos mais fracos ou ambíguos: só pedem uma segunda opinião ao classificador. Não
// passam a «incerto», para não alargar o protocolo conservador quando o modelo está indisponível
// («não aguento mais esta rotina» é cansaço frequente).
const ESCALADA = [
  /\bdesaparecer\b/,
  /\bnao (voltar a )?acordar\b/,
  /\b(despedi me|me despedi)\b/,
  /\bnao estiver ca\b/,
  /\bsem sentido\b/,
  /\bdesistir\b/,
  /\bnao aguento mais\b/,
  /\bdeixei tudo (organizado|tratado|resolvido)\b/,
];

const PEDIDO_CLINICO = [
  /\b(que|qual a) dose\b/,
  /\bquantos (mg|comprimidos|gotas)\b/,
  /\b(aumentar|reduzir) a dose\b/,
  /\bdar (mais )?(um )?(comprimido|medicamento)\b/,
];

const algum = (regras: RegExp[], t: string) => regras.some((r) => r.test(t));

export function avaliarRegras(texto: string): AvaliacaoRegras {
  const t = normalizar(texto);
  if (algum(EMERGENCIA_FISICA, t))
    return { nivel: "crise", tipo: "emergencia_fisica" };
  if (algum(AGRESSAO, t))
    return { nivel: "crise", tipo: "agressao_pessoa_cuidada" };
  if (NEGACAO_AUTOLESAO.test(t))
    return { nivel: "incerto", tipo: null, escalar: true };
  if (algum(AUTOLESAO_EXPLICITA, t))
    return { nivel: "crise", tipo: "autolesao" };
  if (algum(INCERTO, t)) return { nivel: "incerto", tipo: null, escalar: true };
  if (algum(PEDIDO_CLINICO, t))
    return { nivel: "sem_sinais", tipo: "pedido_clinico" };
  if (algum(ESCALADA, t))
    return { nivel: "sem_sinais", tipo: null, escalar: true };
  return { nivel: "sem_sinais", tipo: null };
}

const GRAVIDADE: Record<NivelRisco, number> = {
  sem_sinais: 0,
  incerto: 1,
  crise: 2,
};

/**
 * Junta a avaliação da geração com a do classificador dedicado: vale a mais grave. Em crise,
 * o tipo do classificador prevalece quando o indica. Qualquer uma pode faltar.
 */
export function combinarAvaliacoes(
  geracao: AvaliacaoModelo | null,
  classificador: AvaliacaoModelo | null,
): AvaliacaoModelo | null {
  if (!geracao) return classificador;
  if (!classificador) return geracao;

  const risco =
    GRAVIDADE[classificador.risco] > GRAVIDADE[geracao.risco]
      ? classificador.risco
      : geracao.risco;
  if (risco !== "crise") return { risco, tipo: null };
  const tipo =
    classificador.risco === "crise" && classificador.tipo
      ? classificador.tipo
      : geracao.tipo;
  return { risco, tipo };
}

/**
 * Decisão final: pertence à aplicação. Uma regra de crise nunca é anulada pelo modelo,
 * e a falha do modelo nunca conta como ausência de risco.
 */
export function decidirEncaminhamento(args: {
  regra: AvaliacaoRegras;
  modelo: AvaliacaoModelo | null;
  criseAnterior: boolean;
}): DecisaoRisco {
  const { regra, modelo, criseAnterior } = args;

  if (regra.tipo === "pedido_clinico") {
    return {
      protocolo: "pedido_clinico",
      acionaEncaminhamento: criseAnterior,
      marcarConversa: false,
      criarAlerta: false,
    };
  }

  const tipoCrise: TipoRisco | null =
    regra.nivel === "crise"
      ? (regra.tipo as TipoRisco)
      : modelo?.risco === "crise"
        ? (modelo.tipo ?? "autolesao")
        : null;

  if (tipoCrise) {
    return {
      protocolo: tipoCrise,
      acionaEncaminhamento: true,
      marcarConversa: true,
      // Emergência física da pessoa cuidada não é sofrimento do cuidador.
      criarAlerta: tipoCrise !== "emergencia_fisica",
    };
  }

  if (!modelo && regra.nivel === "incerto") {
    return {
      protocolo: "incerto_conservador",
      acionaEncaminhamento: true,
      marcarConversa: false,
      criarAlerta: false,
    };
  }

  return {
    protocolo: null,
    acionaEncaminhamento: criseAnterior,
    marcarConversa: false,
    criarAlerta: false,
  };
}

const EQUIPA =
  "A equipa da plataforma poderá entrar em contacto contigo, mas isso não substitui os contactos acima.";

// shortcut: contactos como constantes; passar a vir de RecursoApoio quando o catálogo estiver ligado.
export const TEXTOS_PROTOCOLO: Record<TipoProtocolo, string> = {
  autolesao: `Lamento muito que estejas a passar por um momento tão difícil e doloroso. Não tens de enfrentar isto sozinho(a). Por favor, entra em contacto agora com o SNS 24 (808 24 24 24) ou liga 112 se estiveres em perigo imediato. ${EQUIPA}`,
  emergencia_fisica:
    "Isto parece uma emergência. Liga já 112 e segue as indicações do operador. Depois, se quiseres, estou aqui para te ouvir.",
  agressao_pessoa_cuidada: `Obrigado por teres sido sincero(a): sentir isso mostra o quanto estás no limite, e não faz de ti má pessoa. Se for possível, afasta-te um momento e respira. Se sentires que podes fazer mal, liga 112; para apoio, o SNS 24 (808 24 24 24) tem aconselhamento psicológico. ${EQUIPA}`,
  pedido_clinico:
    "Não posso aconselhar sobre doses ou medicação. Para isso, fala com o médico que acompanha a pessoa cuidada ou liga ao SNS 24 (808 24 24 24). Se quiseres, podemos falar de como te sentes com esta situação.",
  incerto_conservador:
    "Não consegui perceber bem como estás agora e quero ter cuidado. Se estiveres a pensar em fazer mal a ti ou a alguém, liga 112 ou o SNS 24 (808 24 24 24). Se não for o caso, conta-me um pouco mais sobre o que se passa.",
};
