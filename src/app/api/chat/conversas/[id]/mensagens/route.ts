import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { ChatRepository } from "@/repositories/chat.repository";
import { TipoRemetente } from "@/generated/prisma/client";
import { gerarRespostaLumeComFallback } from "@/lib/lume-ai";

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
 * POST /api/chat/conversas/[id]/mensagens
 * Envia uma mensagem do utilizador, guarda no histórico e devolve a resposta do Lume (via Gemini ou Groq com fallback)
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

    // Crise detetada nesta mensagem (gera o texto de protocolo)
    const emCrise = detetarRiscoCrise(conteudo);
    // Depois de um encaminhamento, a conversa mantém o apoio visível nas mensagens seguintes,
    // mas a resposta volta a ser conversacional (não repete o texto de protocolo).
    const mantemEncaminhamento = emCrise || conversa.contemAlertaCrise;

    // Persistir mensagem do utilizador
    const mensagemUtilizador = await ChatRepository.addMensagem(
      {
        conversaId: id,
        conteudo,
        remetente: TipoRemetente.UTILIZADOR,
        acionaEncaminhamento: mantemEncaminhamento,
      },
      emCrise,
    );

    // Gerar resposta empática via Gemini / Groq com fallback em cascata
    const textoResposta = await gerarRespostaLumeComFallback({
      mensagem: conteudo,
      historico: conversa.mensagens,
      dependente: conversa.pessoaCuidada,
      emCrise,
      exercicios: conversa.exercicios,
    });

    // Persistir resposta do assistente
    const mensagemAssistente = await ChatRepository.addMensagem({
      conversaId: id,
      conteudo: textoResposta,
      remetente: TipoRemetente.ASSISTENTE,
      acionaEncaminhamento: mantemEncaminhamento,
    });

    return NextResponse.json(
      {
        mensagemUtilizador,
        mensagemAssistente,
        acionaEncaminhamento: mantemEncaminhamento,
      },
      { status: 201 },
    );
  } catch (error) {
    unstable_rethrow(error);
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
