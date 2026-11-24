import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { ChatRepository } from "@/repositories/chat.repository";
import { MemoriaRepository } from "@/repositories/memoria.repository";
import { memoriaDeMicropausa } from "@/lib/lume/memoria";
import { ImpactoAlivio, Mensagem, TipoRemetente } from "@/generated/prisma/client";

const VALID_IMPACTOS = Object.values(ImpactoAlivio);

const RESPOSTAS_ADAPTADAS: Record<
  ImpactoAlivio,
  { mensagemLume: string; sugerirApoioProfissional: boolean }
> = {
  MELHOR: {
    mensagemLume:
      "Que bom que este momento ajudou. Podemos continuar ao teu ritmo.",
    sugerirApoioProfissional: false,
  },
  IGUAL: {
    mensagemLume:
      "Obrigado por me dizeres. Nem sempre uma pausa muda o que sentimos. Queres experimentar outro exercício ou falar sobre o que te está a pesar?",
    sugerirApoioProfissional: false,
  },
  PIOR: {
    mensagemLume:
      "Não precisas de continuar o exercício. Lamento que estejas a sentir-te assim — podemos conversar com calma ou procurar apoio profissional agora.",
    sugerirApoioProfissional: true,
  },
};

/**
 * POST /api/chat/micropausa-feedback
 * Guarda a avaliação (MELHOR, IGUAL, PIOR) de alívio da micropausa
 */
export async function POST(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json();
    const { avaliacaoFinal, conversaId, titulo, duracaoMinutos, instrucoes } =
      body;

    // Validar avaliação submetida (MELHOR, IGUAL, PIOR)
    if (
      !avaliacaoFinal ||
      !VALID_IMPACTOS.includes(avaliacaoFinal as ImpactoAlivio)
    ) {
      return NextResponse.json(
        {
          error:
            "Avaliação inválida. Os valores permitidos são: MELHOR, IGUAL ou PIOR.",
        },
        { status: 400 },
      );
    }

    // Se vier associada a uma conversa, validar posse da conversa
    let criseNaConversa = false;
    let pessoaCuidadaId: string | null = null;
    if (conversaId) {
      if (typeof conversaId !== "string") {
        return NextResponse.json(
          { error: "Identificador de conversa inválido." },
          { status: 400 },
        );
      }

      const conversa = await ChatRepository.findConversaByIdAndCuidador(
        conversaId,
        session.userId,
      );
      if (!conversa) {
        return NextResponse.json(
          { error: "Conversa não encontrada ou sem permissão." },
          { status: 404 },
        );
      }
      criseNaConversa = conversa.contemAlertaCrise;
      pessoaCuidadaId = conversa.pessoaCuidadaId;
    }

    // Persistir avaliação da micropausa
    const impacto = avaliacaoFinal as ImpactoAlivio;
    const registoExercicio = await ChatRepository.registarFeedbackMicropausa({
      cuidadorId: session.userId,
      titulo: typeof titulo === "string" ? titulo : undefined,
      duracaoMinutos:
        typeof duracaoMinutos === "number" && duracaoMinutos > 0
          ? duracaoMinutos
          : undefined,
      instrucoes: typeof instrucoes === "string" ? instrucoes : undefined,
      avaliacaoFinal: impacto,
      conversaId: conversaId ?? null,
    });

    // Experiência declarada guardada na memória (só com adesão e fora de crise); nunca bloqueia.
    if (conversaId && !criseNaConversa) {
      try {
        const { ativa } = await MemoriaRepository.obterPreferencias(session.userId);
        if (ativa) {
          await MemoriaRepository.criarExtraidas(
            session.userId,
            [memoriaDeMicropausa(registoExercicio.titulo, impacto)],
            { pessoaCuidadaId, conversaOrigemId: conversaId },
          );
        }
      } catch (err) {
        console.error("Erro ao guardar memória da micropausa:", err);
      }
    }

    const adaptacao = RESPOSTAS_ADAPTADAS[impacto];
    const idConversaFinal = conversaId ?? registoExercicio.conversaId;

    // Registar a mensagem adaptada do Lume no histórico da conversa
    let mensagemAssistente: Mensagem | null = null;
    if (idConversaFinal) {
      mensagemAssistente = await ChatRepository.addMensagem({
        conversaId: idConversaFinal,
        conteudo: adaptacao.mensagemLume,
        remetente: TipoRemetente.ASSISTENTE,
        acionaEncaminhamento: adaptacao.sugerirApoioProfissional,
      });
    }

    return NextResponse.json(
      {
        message: "Avaliação da micropausa registada com sucesso.",
        exercicio: registoExercicio,
        adaptacao,
        mensagem: mensagemAssistente,
        mensagemAssistente,
        conversaId: idConversaFinal,
      },
      { status: 201 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao registar feedback da micropausa:", error);
    return NextResponse.json(
      { error: "Erro interno ao guardar a avaliação da micropausa." },
      { status: 500 },
    );
  }
}
