import { normalizar } from "./risco";

// Respostas locais quando a IA não está disponível. Regras simples e previsíveis: não
// "compreendem" a conversa. A segurança (crise, pedido clínico) é tratada antes, em risco.ts.
// Textos a validar por especialista; sem diagnósticos, medicação, contactos ou certezas emocionais.

export interface EntradaFallback {
  mensagem: string;
  historico: Array<{ remetente: string; conteudo: string }>;
  exercicios?: Array<{ avaliacaoFinal?: string | null }>;
  /** Só usado em texto local; nunca sai do servidor. */
  nomePessoa?: string | null;
  /** Memória do cuidador (já vazia se desativada). */
  memorias?: Array<{ categoria: string; texto: string }>;
}

// Uma recusa guardada em memória sobre exercícios conta como recusa persistente.
const TEMA_EXERCICIO = /\b(exercicios?|pausas?|micropausas?|respirac\w*|respirar|alongamentos?)\b/;

const RECUSA_EXERCICIOS = [
  /\bnao (quero|preciso de|me apetece) (fazer )?(mais )?(exercicios?|pausas?|micropausas?|respirar|respiracao|alongamentos?)\b/,
  /\b(sem|chega de|dispenso) (mais )?(exercicios?|pausas?|micropausas?)\b/,
];
const ESCUTA = [
  /\b(so|apenas) (queria|quero|preciso de|gostava de) (ser ouvid[oa]|conversar|desabafar|falar)\b/,
  /\b(queria|quero|preciso de|gostava de) (so |apenas )?(conversar|desabafar|ser ouvid[oa])\b/,
];
const FEEDBACK_NEGATIVO = [
  /\bnao (ajudou|adiantou|resultou|funcionou)\b/,
  /\bcontinua na mesma\b/,
  /\b(fez me|deixou me) (sentir )?pior\b/,
  /\bsinto me pior\b/,
];
const FEEDBACK_POSITIVO = [
  /\b(ajudou me|ajudou bastante|resultou|senti me melhor|fez me bem|fez me sentir melhor)\b/,
];
const SOLIDAO = [/\b(sozinh[oa]|sem apoio|ninguem)\b/];
const CARGA = [
  /\b(tarefas?|stress|stressad[oa]|organizar|sem tempo|tanto para fazer|sobrecarregad[oa])\b/,
];
const CANSACO = [
  /\b(cansad[oa]|cansaco|exaust\w*|esgotad[oa]|sem energia|sem forcas|dormir|sono)\b/,
];
const TRISTEZA = [
  /\b(triste|tristeza|culpa|culpad[oa]|chorar|choro|desanimad[oa]|desesperad[oa]|desespero)\b/,
];
const AGRADECIMENTO = /^(muito )?obrigad[oa]( pelo apoio| por tudo)?$/;

const algum = (regras: RegExp[], t: string) => regras.some((r) => r.test(t));

/**
 * O cuidador recusou exercícios: agora, antes na conversa, ou numa memória guardada.
 * Partilhada com os exercícios do chat (lume/exercicios.ts).
 */
export function recusouExercicios(args: {
  mensagem: string;
  historico: Array<{ remetente: string; conteudo: string }>;
  memorias?: Array<{ categoria: string; texto: string }>;
}): boolean {
  const naConversa = args.historico.some(
    (m) =>
      m.remetente === "UTILIZADOR" &&
      algum(RECUSA_EXERCICIOS, normalizar(m.conteudo)),
  );
  const emMemoria = (args.memorias ?? []).some(
    (m) =>
      (m.categoria === "RECUSA" || m.categoria === "ESTRATEGIA_NAO_UTIL") &&
      TEMA_EXERCICIO.test(normalizar(m.texto)),
  );
  return (
    naConversa || emMemoria || algum(RECUSA_EXERCICIOS, normalizar(args.mensagem))
  );
}

const TEXTOS = {
  recusa: [
    "Está bem, sem exercícios. Podemos simplesmente conversar. Se te apetecer, conta-me o que está a pesar mais neste momento.",
    "Respeito isso: não vamos fazer nenhum exercício. Estou aqui para te ouvir. Como tem sido o teu dia?",
    "Combinado, deixamos os exercícios de lado. O espaço é teu: podes desabafar à vontade.",
  ],
  escuta: [
    "Claro, podemos só conversar. Estou aqui para te ouvir, ao teu ritmo. Por onde queres começar?",
    "Não é preciso nenhum plano: diz-me o que te apetecer. Estou a ouvir-te.",
    "Pode ser só uma conversa, sem pressa. O que te apetece contar hoje?",
  ],
  feedbackNegativo: [
    "Obrigado por me dizeres. Pode ser frustrante tentar abrandar e não resultar, e não precisas de forçar mais nenhum exercício agora. Se quiseres, conta-me o que está a pesar mais neste momento.",
    "Obrigado por me contares. Se não ajudou, não vamos insistir nisso. Queres falar sobre o que está a pesar mais?",
    "Percebo que não tenha resultado, e não precisas de tentar outra vez agora. Estou aqui para te ouvir se quiseres desabafar.",
  ],
  feedbackPositivo: [
    "Fico contente que tenha ajudado. Se quiseres, conta-me como tens estado desde então, sem obrigação de fazer mais pausas.",
    "Bom saber que esse momento te fez bem. Queres falar um pouco sobre como estás agora?",
  ],
  solidao: [
    "Obrigado por me dizeres isso. Cuidar sem companhia pode pesar muito. Há algum familiar ou amigo com quem possas falar esta semana? Ou, se preferires, conta-me aqui como tem sido.",
    "Sentires-te sem apoio é difícil, e é bom teres dito. Queres contar-me como tem sido? Estou aqui.",
  ],
  cargaComSugestao: [
    (ref: string) =>
      `Parece estar a ser um dia muito exigente${ref}. Podemos escolher uma pequena tarefa de cada vez. O que te pesa mais agora, ou preferes uma micropausa de 2 minutos para respirar?`,
    (ref: string) =>
      `Há muita coisa em cima de ti${ref}. Que tal escolher só uma prioridade para hoje? Se quiseres, podemos também fazer uma micropausa de 2 minutos.`,
  ],
  cargaSemSugestao: [
    (ref: string) =>
      `Parece estar a ser um dia muito exigente${ref}. Podemos escolher uma pequena prioridade de cada vez. O que te parece mais urgente, ou preferes desabafar um pouco?`,
    (ref: string) =>
      `Há muita coisa em cima de ti${ref}. Se quiseres, escolhemos só uma prioridade para hoje, ou contas-me como correu o dia.`,
  ],
  cansacoComSugestao: [
    "O cansaço que descreves é legítimo, e o teu descanso conta tanto como o cuidado que prestas. Que tal uma micropausa guiada de 2 minutos para abrandar?",
    "Dá para perceber que tens dado muito de ti. Se te apetecer, uma micropausa de 2 minutos pode ajudar a abrandar; senão, podemos só conversar.",
  ],
  cansacoSemSugestao: [
    "O cansaço que descreves é legítimo, e o teu descanso conta tanto como o cuidado que prestas. Queres contar-me como foi o teu dia?",
    "Dá para perceber que tens dado muito de ti. Queres contar-me o que mais te desgasta?",
  ],
  tristeza: [
    "Obrigado por partilhares isso. Dias assim acontecem a quem cuida, e não tens de os viver sozinho(a). Queres contar-me um pouco mais sobre o que aconteceu?",
    "Estou aqui contigo, sem julgamentos. Queres contar-me o que se passou?",
  ],
  agradecimento: [
    "De nada. Estou aqui se quiseres continuar a conversar.",
    "Se precisares, é só dizer. Queres acrescentar alguma coisa?",
  ],
  neutro: [
    "Obrigado por partilhares isso comigo. Conta-me mais sobre o que estás a sentir ou a viver neste momento.",
    "Estou a ouvir-te. Queres contar-me um pouco mais?",
    "Estou aqui para te ouvir, sem pressa. O que gostavas de partilhar?",
  ],
};

export function gerarRespostaLocal(entrada: EntradaFallback): string {
  const t = normalizar(entrada.mensagem);
  const nAssistente = entrada.historico.filter(
    (m) => m.remetente === "ASSISTENTE",
  ).length;
  // Variantes deterministas: a mesma intenção em respostas seguidas não repete a frase.
  const escolher = <T>(lista: T[]): T => lista[nAssistente % lista.length];

  const recusa = recusouExercicios({
    mensagem: entrada.mensagem,
    historico: entrada.historico,
    memorias: entrada.memorias,
  });
  const pausaSemResultado = (entrada.exercicios ?? []).some(
    (e) => e.avaliacaoFinal === "IGUAL" || e.avaliacaoFinal === "PIOR",
  );
  const jaFezPausa = (entrada.exercicios ?? []).length > 0;
  // Só se sugere uma micropausa sem recusa, sem feedback negativo e sem pausa recente.
  const podeSugerir = !recusa && !pausaSemResultado && !jaFezPausa;
  const ref = entrada.nomePessoa ? ` ao cuidar de ${entrada.nomePessoa}` : "";

  if (algum(RECUSA_EXERCICIOS, t)) return escolher(TEXTOS.recusa);
  if (algum(ESCUTA, t)) return escolher(TEXTOS.escuta);
  if (algum(FEEDBACK_NEGATIVO, t)) return escolher(TEXTOS.feedbackNegativo);
  if (algum(FEEDBACK_POSITIVO, t)) return escolher(TEXTOS.feedbackPositivo);
  if (algum(SOLIDAO, t)) return escolher(TEXTOS.solidao);
  if (algum(CARGA, t)) {
    return escolher(
      podeSugerir ? TEXTOS.cargaComSugestao : TEXTOS.cargaSemSugestao,
    )(ref);
  }
  if (algum(CANSACO, t)) {
    return escolher(
      podeSugerir ? TEXTOS.cansacoComSugestao : TEXTOS.cansacoSemSugestao,
    );
  }
  if (algum(TRISTEZA, t)) return escolher(TEXTOS.tristeza);
  if (AGRADECIMENTO.test(t.replace(/[.!?,;]+/g, "").trim())) {
    return escolher(TEXTOS.agradecimento);
  }
  // Sem intenção reconhecida: se a última micropausa não resultou, valida isso; senão, convite aberto.
  return escolher(pausaSemResultado ? TEXTOS.feedbackNegativo : TEXTOS.neutro);
}
