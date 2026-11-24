import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { ChatRepository } from "@/repositories/chat.repository";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/chat/conversas/[id]
 * Devolve os detalhes e todas as mensagens de uma conversa
 */
export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;
    const encontrada = await ChatRepository.findConversaWithMensagens(
      id,
      session.userId
    );

    if (!encontrada) {
      return NextResponse.json(
        { error: "Conversa não encontrada." },
        { status: 404 }
      );
    }

    // Uma conversa parada há muito tempo é dada como terminada ao ser aberta.
    const conversa = await ChatRepository.encerrarSeInativa(encontrada);

    return NextResponse.json(
      { conversa: ChatRepository.paraCliente(conversa) },
      { status: 200 },
    );
  } catch (error) {
    console.error("Erro ao obter conversa:", error);
    return NextResponse.json(
      { error: "Erro interno ao carregar a conversa." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/chat/conversas/[id]
 * Encerra imediatamente a conversa ativa 
 */
export async function PATCH(_request: Request, context: RouteContext) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;
    const existente = await ChatRepository.findConversaByIdAndCuidador(
      id,
      session.userId
    );

    if (!existente) {
      return NextResponse.json(
        { error: "Conversa não encontrada." },
        { status: 404 }
      );
    }

    const encerrada = await ChatRepository.encerrarConversa(id);

    return NextResponse.json(
      {
        message: "Conversa encerrada com sucesso.",
        conversa: encerrada,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao encerrar conversa:", error);
    return NextResponse.json(
      { error: "Erro interno ao encerrar a conversa." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/chat/conversas/[id]
 * Elimina uma conversa específica do histórico
 */
export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;
    const existente = await ChatRepository.findConversaByIdAndCuidador(
      id,
      session.userId
    );

    if (!existente) {
      return NextResponse.json(
        { error: "Conversa não encontrada." },
        { status: 404 }
      );
    }

    await ChatRepository.deleteConversaById(id);

    return NextResponse.json(
      { message: "Conversa eliminada com sucesso." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao eliminar conversa:", error);
    return NextResponse.json(
      { error: "Erro interno ao eliminar a conversa." },
      { status: 500 }
    );
  }
}