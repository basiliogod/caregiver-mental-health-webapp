import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { MoodRepository } from "@/repositories/mood.repository";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/humor/[id]
 * Devolve os detalhes de um registo pontual
 */
export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;

    const registo = await MoodRepository.findById(id);
    if (!registo) {
      return NextResponse.json(
        { error: "Registo emocional não encontrado." },
        { status: 404 }
      );
    }

    if (registo.cuidadorId !== session.userId) {
      return NextResponse.json(
        { error: "Sem permissão para consultar este registo." },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { registo, entry: registo },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao obter registo de humor:", error);
    return NextResponse.json(
      { error: "Erro interno ao carregar o registo." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/humor/[id]
 * Elimina um registo pontual do histórico
 */
export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;

    const registo = await MoodRepository.findById(id);
    if (!registo) {
      return NextResponse.json(
        { error: "Registo emocional não encontrado." },
        { status: 404 }
      );
    }

    if (registo.cuidadorId !== session.userId) {
      return NextResponse.json(
        { error: "Sem permissão para eliminar este registo." },
        { status: 403 }
      );
    }

    await MoodRepository.deleteById(id);

    return NextResponse.json(
      { message: "Registo eliminado com sucesso." },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao eliminar registo de humor:", error);
    return NextResponse.json(
      { error: "Não foi possível eliminar o registo. Tente novamente." },
      { status: 500 }
    );
  }
}