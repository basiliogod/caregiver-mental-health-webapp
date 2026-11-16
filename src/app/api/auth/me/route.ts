import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { UserRepository } from "@/repositories/user.repository";

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const utilizador = await UserRepository.findById(session.userId);
    if (!utilizador) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    return NextResponse.json(
      {
        user: {
          id: utilizador.id,
          email: utilizador.email,
          username: utilizador.username,
          role: utilizador.role,
          temaEscuro: utilizador.temaEscuro,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    return NextResponse.json({ user: null }, { status: 500 });
  }
}

/**
 * PATCH /api/auth/me
 * Atualiza preferências do utilizador autenticado (ex.: modo escuro)
 */
export async function PATCH(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json();
    const { temaEscuro } = body;

    if (typeof temaEscuro !== "boolean") {
      return NextResponse.json(
        { error: "O campo temaEscuro deve ser um booleano (true ou false)." },
        { status: 400 }
      );
    }

    const utilizadorAtualizado = await UserRepository.updateTemaEscuro(
      session.userId,
      temaEscuro
    );

    return NextResponse.json(
      {
        message: "Preferência de tema atualizada com sucesso.",
        temaEscuro: utilizadorAtualizado.temaEscuro,
      },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao atualizar preferência de tema:", error);
    return NextResponse.json(
      { error: "Erro interno ao atualizar preferência de tema." },
      { status: 500 }
    );
  }
}
