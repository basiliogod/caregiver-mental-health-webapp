import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCuidador } from "@/lib/api-caregiver";
import { MAX_TEXTO, validarTexto } from "@/lib/lume/memoria";
import { MemoriaRepository } from "@/repositories/memoria.repository";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const NAO_ENCONTRADA = { error: "Memória não encontrada." };

/**
 * PATCH /api/chat/memoria/[id]
 * Edita o texto de uma memória (passa a "editada" e renova o prazo).
 */
export async function PATCH(request: Request, context: RouteContext) {
  try {
    const cuidador = await getCuidador();
    if (!cuidador) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const texto = validarTexto(body?.texto);
    if (!texto) {
      return NextResponse.json(
        { error: `O texto deve ter entre 1 e ${MAX_TEXTO} caracteres.` },
        { status: 400 },
      );
    }

    const { id } = await context.params;
    const editada = await MemoriaRepository.editar(id, cuidador.id, texto);
    if (!editada) {
      return NextResponse.json(NAO_ENCONTRADA, { status: 404 });
    }
    return NextResponse.json({ message: "Memória atualizada." }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao editar memória do Lume:", error);
    return NextResponse.json(
      { error: "Não foi possível editar a memória." },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/chat/memoria/[id]
 * Apaga uma memória do cuidador autenticado.
 */
export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const cuidador = await getCuidador();
    if (!cuidador) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;
    const apagada = await MemoriaRepository.apagar(id, cuidador.id);
    if (!apagada) {
      return NextResponse.json(NAO_ENCONTRADA, { status: 404 });
    }
    return NextResponse.json({ message: "Memória apagada." }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao apagar memória do Lume:", error);
    return NextResponse.json(
      { error: "Não foi possível apagar a memória." },
      { status: 500 },
    );
  }
}
