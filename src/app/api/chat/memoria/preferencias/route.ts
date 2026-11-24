import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCuidador } from "@/lib/api-caregiver";
import { MemoriaRepository } from "@/repositories/memoria.repository";

/**
 * PUT /api/chat/memoria/preferencias
 * Ativa ou desativa a memória do Lume. Desativar suspende leitura e escrita, sem apagar.
 */
export async function PUT(request: Request) {
  try {
    const cuidador = await getCuidador();
    if (!cuidador) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (typeof body?.ativa !== "boolean") {
      return NextResponse.json(
        { error: "Indique se a memória deve ficar ativa (true ou false)." },
        { status: 400 },
      );
    }

    await MemoriaRepository.definirAtiva(cuidador.id, body.ativa);
    return NextResponse.json({ ativa: body.ativa }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao atualizar a adesão à memória do Lume:", error);
    return NextResponse.json(
      { error: "Não foi possível atualizar a preferência." },
      { status: 500 },
    );
  }
}
