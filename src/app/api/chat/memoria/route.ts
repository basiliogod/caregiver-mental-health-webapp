import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCuidador } from "@/lib/api-caregiver";
import { MAX_MEMORIAS_CONTA, RETENCAO_DIAS } from "@/lib/lume/memoria";
import { MemoriaRepository } from "@/repositories/memoria.repository";

/**
 * GET /api/chat/memoria
 * Estado da adesão e memórias válidas do cuidador autenticado.
 */
export async function GET() {
  try {
    const cuidador = await getCuidador();
    if (!cuidador) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const [preferencias, memorias] = await Promise.all([
      MemoriaRepository.obterPreferencias(cuidador.id),
      MemoriaRepository.listar(cuidador.id),
    ]);

    return NextResponse.json(
      {
        ativa: preferencias.ativa,
        versaoInformacao: preferencias.versaoInformacao,
        limite: MAX_MEMORIAS_CONTA,
        retencaoDias: RETENCAO_DIAS,
        memorias,
      },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao obter a memória do Lume:", error);
    return NextResponse.json(
      { error: "Não foi possível carregar a memória do Lume." },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/chat/memoria
 * Apaga toda a memória do cuidador (a adesão mantém-se como está).
 */
export async function DELETE() {
  try {
    const cuidador = await getCuidador();
    if (!cuidador) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const apagadas = await MemoriaRepository.apagarTodas(cuidador.id);
    return NextResponse.json({ apagadas }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao apagar a memória do Lume:", error);
    return NextResponse.json(
      { error: "Não foi possível apagar a memória do Lume." },
      { status: 500 },
    );
  }
}
