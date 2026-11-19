import { NextResponse } from "next/server";
import { UserRepository } from "@/repositories/user.repository";
import { getCurrentSession, clearSessionCookie } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { invalidateWellbeingCache } from "@/lib/bem-estar/cache-invalidation";

export async function DELETE() {
  try {
    // Verificar se existe sessão ativa
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: "Não autenticado." },
        { status: 401 }
      );
    }

    // Verificar se o utilizador existe
    const utilizador = await UserRepository.findById(session.userId);
    if (!utilizador) {
      await clearSessionCookie();
      return NextResponse.json(
        { error: "Conta não encontrada." },
        { status: 404 }
      );
    }

    // Eliminar conta e dados associados
    await UserRepository.deleteById(session.userId);
    invalidateWellbeingCache(session.userId, "all");
    revalidatePath("/bem-estar", "layout");

    // Limpar cookie da sessão
    await clearSessionCookie();

    return NextResponse.json(
      { message: "Conta e todos os dados associados eliminados definitivamente." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao eliminar conta:", error);
    return NextResponse.json(
      { error: "Não foi possível eliminar a conta. Tente novamente." },
      { status: 500 }
    );
  }
}
