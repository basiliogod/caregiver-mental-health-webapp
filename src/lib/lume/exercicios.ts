import type { RiscoModelo } from "./risco";
import { RITMO_4_6, type RitmoConfig } from "./ritmo";

// Biblioteca fixa de micro-intervenções para dar dentro do chat. O modelo só escolhe um `id`;
// os passos vêm sempre daqui. Conteúdo de bem-estar geral, a validar por especialista antes de
// qualquer uso com dados reais. Não substitui apoio profissional.
//
// Partilhada pelo servidor (texto da resposta) e pelo cliente (componente de exercício guiado):
// por isso só tem dados e funções puras.

/** Forma de interação: o componente de exercício escolhe a variante por este campo. */
export type TipoExercicio = "ritmo" | "passos" | "compromisso";

export interface Passo {
  texto: string;
  /** Duração sugerida do passo, só como guia opcional na interface. */
  segundos?: number;
  /** Aviso de segurança: na interface fica sempre visível em vez de ser um passo. */
  aviso?: boolean;
}

export interface ExercicioChat {
  id: string;
  titulo: string;
  duracao: string;
  /** Para o modelo decidir quando propor. */
  quando: string;
  tipo: TipoExercicio;
  passos: Passo[];
  /** Só no tipo «ritmo». */
  ritmo?: RitmoConfig;
  /** Só no tipo «compromisso»: o que se pergunta no fim, sem guardar nada. */
  compromisso?: { pergunta: string; sugestoes: string[] };
}

export const EXERCICIOS: ExercicioChat[] = [
  {
    id: "respiracao-4-6",
    titulo: "Respiração 4-6",
    duracao: "1 minuto",
    quando: "nervosismo, ansiedade ou mente acelerada",
    tipo: "ritmo",
    ritmo: RITMO_4_6,
    passos: [
      { texto: "Senta-te de forma confortável e pousa as mãos no colo." },
      { texto: "Inspira pelo nariz, devagar, contando até 4." },
      { texto: "Expira pela boca, ainda mais devagar, contando até 6." },
      { texto: "Repete 5 vezes, sem pressa." },
    ],
  },
  {
    id: "ancorar-sentidos",
    titulo: "Ancorar nos sentidos (5-4-3-2-1)",
    duracao: "2 minutos",
    quando: "pensamentos acelerados, sobrecarga ou sensação de estar desligado",
    tipo: "passos",
    passos: [
      { texto: "Olha à tua volta e nomeia 5 coisas que consegues ver." },
      { texto: "Repara em 4 coisas que podes tocar e sente a textura de uma delas." },
      { texto: "Escuta 3 sons à tua volta." },
      { texto: "Identifica 2 cheiros, ou lembra-te de 2 de que gostas." },
      { texto: "Termina com uma respiração profunda." },
    ],
  },
  {
    id: "alongar-ombros-pescoco",
    titulo: "Alongar ombros e pescoço",
    duracao: "2 minutos",
    quando: "tensão nos ombros, pescoço ou costas, depois de levantar, ajudar ou carregar",
    tipo: "passos",
    passos: [
      { texto: "Senta-te ou fica de pé, com os pés bem assentes no chão." },
      {
        texto: "Eleva os ombros até às orelhas, segura 3 segundos e deixa-os cair devagar. Repete 3 vezes.",
        segundos: 20,
      },
      {
        texto: "Inclina suavemente a cabeça para um lado, sem forçar, e respira 3 vezes. Muda de lado.",
        segundos: 30,
      },
      { texto: "Roda os ombros para trás, 5 vezes.", segundos: 15 },
      { texto: "Se sentires dor, para.", aviso: true },
    ],
  },
  {
    id: "soltar-maxilar-maos",
    titulo: "Soltar o maxilar e as mãos",
    duracao: "1 minuto",
    quando: "tensão acumulada, dentes cerrados, mãos tensas ou irritação",
    tipo: "passos",
    passos: [
      {
        texto: "Fecha as mãos com força durante 3 segundos e abre-as devagar. Repete 3 vezes.",
        segundos: 15,
      },
      {
        texto: "Deixa o maxilar solto, com os dentes ligeiramente afastados e a língua relaxada.",
        segundos: 10,
      },
      { texto: "Respira fundo e deixa os ombros descer ao expirar.", segundos: 10 },
    ],
  },
  {
    id: "frase-gentil",
    titulo: "Uma frase gentil para ti",
    duracao: "1 minuto",
    quando: "culpa, autocrítica ou sensação de que nunca é suficiente",
    tipo: "passos",
    passos: [
      { texto: "Pousa uma mão no peito e respira devagar." },
      { texto: "Pensa numa pessoa querida na tua situação: o que lhe dirias?" },
      {
        texto: "Diz a ti próprio/a, em pensamento: «Estou a fazer o melhor que consigo, e isso conta.»",
      },
      { texto: "Fica mais uma respiração com essa frase." },
    ],
  },
  {
    id: "respiro-10-minutos",
    titulo: "Planear um respiro de 10 minutos",
    duracao: "3 minutos",
    quando: "sobrecarga, falta de tempo para si ou sensação de que não pára",
    tipo: "compromisso",
    compromisso: {
      pergunta: "Quando vai ser o teu respiro de 10 minutos?",
      sugestoes: ["Depois do almoço", "Ao fim da tarde", "Antes de deitar"],
    },
    passos: [
      { texto: "Escolhe um momento de hoje ou de amanhã em que possas ter 10 minutos só para ti." },
      { texto: "Pensa numa tarefa pequena que possa esperar, ou que alguém possa fazer por ti." },
      { texto: "Decide o que vais fazer nesses 10 minutos (um chá, ouvir música, estar à janela)." },
      { texto: "Anota o momento, para o tornares um compromisso." },
    ],
  },
];

export const IDS_EXERCICIOS = EXERCICIOS.map((e) => e.id);

/** Texto dos passos, em texto simples (o chat não interpreta markdown). */
export function formatarExercicio(e: ExercicioChat): string {
  const passos = e.passos.map((p, i) => `${i + 1}. ${p.texto}`).join("\n");
  return `${e.titulo} (${e.duracao})\n${passos}`;
}

/**
 * Inverso de «resposta + "\n\n" + formatarExercicio(e)»: separa o texto do Lume do exercício que
 * a aplicação juntou. Se o fim da mensagem não coincidir exatamente com um exercício da
 * biblioteca (por exemplo, mensagens antigas), devolve o texto inteiro sem exercício.
 */
export function separarExercicio(conteudo: string): {
  texto: string;
  exercicio: ExercicioChat | null;
} {
  for (const e of EXERCICIOS) {
    const sufixo = `\n\n${formatarExercicio(e)}`;
    if (conteudo.endsWith(sufixo)) {
      return { texto: conteudo.slice(0, -sufixo.length), exercicio: e };
    }
  }
  return { texto: conteudo, exercicio: null };
}

/** Minutos inteiros a partir da duração em texto («1 minuto», «3 minutos»); 2 se não for legível. */
export function duracaoEmMinutos(e: ExercicioChat): number {
  const n = Number.parseInt(e.duracao, 10);
  return Number.isInteger(n) && n > 0 ? n : 2;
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
