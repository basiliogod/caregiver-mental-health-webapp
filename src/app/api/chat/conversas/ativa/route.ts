import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { ChatRepository } from "@/repositories/chat.repository";

/**
 * GET /api/chat/conversas/ativa
 * Id da conversa ativa e recente do cuidador (null se não houver), para retomar ao abrir o Lume
 */
export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const ativa = await ChatRepository.findConversaAtivaRecente(session.userId);

    return NextResponse.json({ conversaId: ativa?.id ?? null }, { status: 200 });
  } catch (error) {
    console.error("Erro ao procurar a conversa ativa:", error);
    return NextResponse.json(
      { error: "Erro interno ao procurar a conversa ativa." },
      { status: 500 }
    );
  }
}
