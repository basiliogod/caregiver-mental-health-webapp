import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { MoodRepository } from "@/repositories/mood.repository";

/**
 * GET /api/humor/ultimo
 * Devolve o último registo efetuado pelo cuidador (para o card "o teu ultimo registo" no ecrã de início e bem-estar)
 */
export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const ultimoRegisto = await MoodRepository.findLatestByCuidador(
      session.userId
    );

    return NextResponse.json(
      { registo: ultimoRegisto, entry: ultimoRegisto },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao obter último registo:", error);
    return NextResponse.json(
      { error: "Erro interno ao carregar o último registo." },
      { status: 500 }
    );
  }
}