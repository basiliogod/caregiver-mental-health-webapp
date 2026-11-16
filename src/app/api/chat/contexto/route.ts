import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { ChatRepository } from "@/repositories/chat.repository";

function formatarResumoClinico(
  dependentes: Awaited<
    ReturnType<typeof ChatRepository.getDependentesContexto>
  >,
): string {
  if (dependentes.length === 0) {
    return "O cuidador ainda não registou perfis de pessoas cuidadas.";
  }

  return dependentes
    .map((p) => {
      const doencasStr =
        p.doencas.length > 0
          ? p.doencas.join(", ")
          : "sem patologias registadas";
      const zonasStr =
        p.problemasFisicos.length > 0
          ? p.problemasFisicos
              .map(
                (problema) =>
                  `${problema.zona}${problema.observacao ? `: ${problema.observacao}` : ""}`,
              )
              .join(", ")
          : "nenhuma zona corporal assinalada";
      const obsStr = p.observacoesFisicas
        ? ` Observações físicas: ${p.observacoesFisicas}.`
        : "";

      return `Pessoa cuidada: ${p.nome} (${p.idade} anos, ${p.sexo.toLowerCase()}). Diagnósticos/doenças: ${doencasStr}. Queixas físicas/zonas afetadas: ${zonasStr}.${obsStr}`;
    })
    .join(" | ");
}

/**
 * GET /api/chat/contexto
 * Devolve os dados resumidos do(s) dependente(s) ativo(s) para injetar no assistente Lume
 */
export async function GET(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const dependenteId = searchParams.get("dependenteId");

    const dependentes = await ChatRepository.getDependentesContexto(
      session.userId,
      dependenteId,
    );

    if (dependenteId && dependentes.length === 0) {
      return NextResponse.json(
        { error: "Pessoa cuidada não encontrada ou sem permissão de acesso." },
        { status: 404 },
      );
    }

    const contextoPrompt = formatarResumoClinico(dependentes);

    return NextResponse.json(
      {
        dependentes,
        dependenteAtivo: dependentes[0] ?? null,
        contextoPrompt,
      },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao obter contexto do chat:", error);
    return NextResponse.json(
      { error: "Erro interno ao carregar contexto clínico." },
      { status: 500 },
    );
  }
}
