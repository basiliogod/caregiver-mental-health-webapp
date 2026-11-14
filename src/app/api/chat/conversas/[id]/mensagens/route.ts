import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { ChatRepository } from "@/repositories/chat.repository";
import { PessoaCuidada, TipoRemetente } from "@/generated/prisma/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const PALAVRAS_CRISE = [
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

function detetarRiscoCrise(texto: string): boolean {
  const normalizado = texto.toLowerCase();
  return PALAVRAS_CRISE.some((termo) => normalizado.includes(termo));
}

/**
 * Placeholder estruturado para a integração futura da LLM
 * Quando a API externa de LLM for integrada, substituir apenas o corpo desta função.
 */
async function gerarRespostaAssistente(
  mensagemUtilizador: string,
  dependente: PessoaCuidada | null,
  emCrise: boolean,
): Promise<string> {
  if (emCrise) {
    return "Lamento muito que estejas a passar por um momento tão difícil e doloroso. Não tens de enfrentar isto sozinho(a). Por favor, entra em contacto imediato com o SNS 24 (808 24 24 24) ou com o 112 se estiveres em perigo imediato. Vou mostrar-te os contactos de apoio disponíveis agora.";
  }

  const texto = mensagemUtilizador.toLowerCase();
  const refDependente = dependente ? ` ao cuidar de ${dependente.nome}` : "";

  if (
    texto.includes("stress") ||
    texto.includes("tarefas") ||
    texto.includes("organizar")
  ) {
    return `Parece estar a ser um dia exigente${refDependente}. Podemos escolher uma pequena tarefa de cada vez para aliviar essa carga. O que te pesa mais neste momento, ou preferes fazer uma pausa de 2 minutos para respirar?`;
  }

  if (
    texto.includes("só") ||
    texto.includes("sozinho") ||
    texto.includes("sozinha") ||
    texto.includes("ajuda")
  ) {
    return `Cuidar sem companhia ou apoio pode ser muito desgastante${refDependente}. Há algum familiar, amigo ou associação local com quem possas partilhar um pouco do que estás a sentir hoje?`;
  }

  if (
    texto.includes("cansad") ||
    texto.includes("exaust") ||
    texto.includes("energia") ||
    texto.includes("sono")
  ) {
    return `Tens dedicado muita energia${refDependente}, e o teu descanso também importa. Que tal fazermos agora uma micropausa guiada de 2 minutos para descomprimir?`;
  }

  return `Obrigado por partilhares isso comigo. Estou aqui para te ouvir sem julgamentos${refDependente}. Queres contar-me um pouco mais sobre o que aconteceu hoje ou preferes experimentar um breve exercício de respiração?`;
}

/**
 * POST /api/chat/conversas/[id]/mensagens
 * Envia uma mensagem do utilizador, guarda no histórico e devolve a resposta do Lume
 */
export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const { conteudo } = body;

    if (!conteudo || typeof conteudo !== "string" || conteudo.trim() === "") {
      return NextResponse.json(
        { error: "A mensagem não pode estar vazia." },
        { status: 400 },
      );
    }

    // Verificar posse e estado da conversa
    const conversa = await ChatRepository.findConversaWithMensagens(
      id,
      session.userId,
    );

    if (!conversa) {
      return NextResponse.json(
        { error: "Conversa não encontrada." },
        { status: 404 },
      );
    }

    if (!conversa.ativa) {
      return NextResponse.json(
        { error: "Esta conversa já foi encerrada. Inicie uma nova sessão." },
        { status: 400 },
      );
    }

    // Avaliar risco de crise no texto submetido
    const emCrise = detetarRiscoCrise(conteudo);

    // Persistir mensagem do utilizador
    const mensagemUtilizador = await ChatRepository.addMensagem(
      {
        conversaId: id,
        conteudo,
        remetente: TipoRemetente.UTILIZADOR,
        acionaEncaminhamento: emCrise,
      },
      emCrise,
    );

    // Gerar resposta empática (ponto de integração futura da LLM com contexto clínico)
    const textoResposta = await gerarRespostaAssistente(
      conteudo,
      conversa.pessoaCuidada,
      emCrise,
    );

    // Persistir resposta do assistente
    const mensagemAssistente = await ChatRepository.addMensagem({
      conversaId: id,
      conteudo: textoResposta,
      remetente: TipoRemetente.ASSISTENTE,
      acionaEncaminhamento: emCrise,
    });

    return NextResponse.json(
      {
        mensagemUtilizador,
        mensagemAssistente,
        acionaEncaminhamento: emCrise,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Erro ao processar mensagem do chat:", error);
    return NextResponse.json(
      {
        error:
          "Não foi possível enviar a mensagem. Verifique a ligação e tente novamente.",
      },
      { status: 500 },
    );
  }
}
