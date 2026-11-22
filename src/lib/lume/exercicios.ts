import type { RiscoModelo } from "./risco";

// Biblioteca fixa de micro-intervenções para dar dentro do chat. O modelo só escolhe um `id`;
// os passos vêm sempre daqui. Conteúdo de bem-estar geral, a validar por especialista antes de
// qualquer uso com dados reais. Não substitui apoio profissional.

export interface ExercicioChat {
  id: string;
  titulo: string;
  duracao: string;
  /** Para o modelo decidir quando propor. */
  quando: string;
  passos: string[];
}

export const EXERCICIOS: ExercicioChat[] = [
  {
    id: "respiracao-4-6",
    titulo: "Respiração 4-6",
    duracao: "1 minuto",
    quando: "nervosismo, ansiedade ou mente acelerada",
    passos: [
      "Senta-te de forma confortável e pousa as mãos no colo.",
      "Inspira pelo nariz, devagar, contando até 4.",
      "Expira pela boca, ainda mais devagar, contando até 6.",
      "Repete 5 vezes, sem pressa.",
    ],
  },
  {
    id: "ancorar-sentidos",
    titulo: "Ancorar nos sentidos (5-4-3-2-1)",
    duracao: "2 minutos",
    quando: "pensamentos acelerados, sobrecarga ou sensação de estar desligado",
    passos: [
      "Olha à tua volta e nomeia 5 coisas que consegues ver.",
      "Repara em 4 coisas que podes tocar e sente a textura de uma delas.",
      "Escuta 3 sons à tua volta.",
      "Identifica 2 cheiros, ou lembra-te de 2 de que gostas.",
      "Termina com uma respiração profunda.",
    ],
  },
  {
    id: "alongar-ombros-pescoco",
    titulo: "Alongar ombros e pescoço",
    duracao: "2 minutos",
    quando: "tensão nos ombros, pescoço ou costas, depois de levantar, ajudar ou carregar",
    passos: [
      "Senta-te ou fica de pé, com os pés bem assentes no chão.",
      "Eleva os ombros até às orelhas, segura 3 segundos e deixa-os cair devagar. Repete 3 vezes.",
      "Inclina suavemente a cabeça para um lado, sem forçar, e respira 3 vezes. Muda de lado.",
      "Roda os ombros para trás, 5 vezes.",
      "Se sentires dor, para.",
    ],
  },
  {
    id: "soltar-maxilar-maos",
    titulo: "Soltar o maxilar e as mãos",
    duracao: "1 minuto",
    quando: "tensão acumulada, dentes cerrados, mãos tensas ou irritação",
    passos: [
      "Fecha as mãos com força durante 3 segundos e abre-as devagar. Repete 3 vezes.",
      "Deixa o maxilar solto, com os dentes ligeiramente afastados e a língua relaxada.",
      "Respira fundo e deixa os ombros descer ao expirar.",
    ],
  },
  {
    id: "frase-gentil",
    titulo: "Uma frase gentil para ti",
    duracao: "1 minuto",
    quando: "culpa, autocrítica ou sensação de que nunca é suficiente",
    passos: [
      "Pousa uma mão no peito e respira devagar.",
      "Pensa numa pessoa querida na tua situação: o que lhe dirias?",
      "Diz a ti próprio/a, em pensamento: «Estou a fazer o melhor que consigo, e isso conta.»",
      "Fica mais uma respiração com essa frase.",
    ],
  },
  {
    id: "respiro-10-minutos",
    titulo: "Planear um respiro de 10 minutos",
    duracao: "3 minutos",
    quando: "sobrecarga, falta de tempo para si ou sensação de que não pára",
    passos: [
      "Escolhe um momento de hoje ou de amanhã em que possas ter 10 minutos só para ti.",
      "Pensa numa tarefa pequena que possa esperar, ou que alguém possa fazer por ti.",
      "Decide o que vais fazer nesses 10 minutos (um chá, ouvir música, estar à janela).",
      "Anota o momento, para o tornares um compromisso.",
    ],
  },
];

export const IDS_EXERCICIOS = EXERCICIOS.map((e) => e.id);

/** Texto dos passos, em texto simples (o chat não interpreta markdown). */
export function formatarExercicio(e: ExercicioChat): string {
  const passos = e.passos.map((p, i) => `${i + 1}. ${p}`).join("\n");
  return `${e.titulo} (${e.duracao})\n${passos}`;
}

/** Descrição dos exercícios para o modelo escolher (só ids e quando usar). */
export function catalogoParaModelo(): Array<{ id: string; quando: string }> {
  return EXERCICIOS.map(({ id, quando }) => ({ id, quando }));
}

/**
 * Guardas deterministas: devolve o exercício a juntar à resposta, ou null. A aplicação decide;
 * o modelo só sugere um id.
 */
export function escolherExercicio(args: {
  id: unknown;
  recusou: boolean;
  pausaSemResultado: boolean;
  riscoEfetivo: RiscoModelo;
  criseAnterior: boolean;
  historico: Array<{ remetente: string; conteudo: string }>;
}): ExercicioChat | null {
  const e = EXERCICIOS.find((x) => x.id === args.id);
  if (!e) return null;
  if (args.recusou || args.pausaSemResultado || args.criseAnterior) return null;
  if (args.riscoEfetivo !== "sem_sinais") return null;
  const jaDado = args.historico.some(
    (m) => m.remetente === "ASSISTENTE" && m.conteudo.includes(e.titulo),
  );
  return jaDado ? null : e;
}
