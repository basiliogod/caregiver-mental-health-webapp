import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { AdminRepository, ofuscarEmail } from "@/repositories/admin.repository";
import { Role } from "@/generated/prisma/client";

/**
 * GET /api/admin/cuidadores-risco
 * Query params: ?filtro=por_contactar|contactados|todos
 */
export async function GET(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    if (session.role !== Role.ADMINISTRADOR) {
      return NextResponse.json(
        { error: "Acesso restrito a administradores." },
        { status: 403 },
      );
    }

    // 1. Executar algoritmo de triagem para detetar novos casos de sobrecarga
    await AdminRepository.sincronizarAlertasRisco();

    // 2. Ler filtro pedido pelo painel (suporta aliases como 'pendente' ou 'contactado')
    const { searchParams } = new URL(request.url);
    const filtroParam = searchParams.get("filtro") ?? "por_contactar";
    const filtroNormalizado =
      filtroParam === "pendente"
        ? "por_contactar"
        : filtroParam === "contactado"
          ? "contactados"
          : filtroParam;

    const filtrosValidos = ["por_contactar", "contactados", "todos"] as const;
    const filtro = filtrosValidos.includes(
      filtroNormalizado as (typeof filtrosValidos)[number],
    )
      ? (filtroNormalizado as (typeof filtrosValidos)[number])
      : "por_contactar";

    const [alertasRaw, totalPorContactar] = await Promise.all([
      AdminRepository.findAlertasRisco(filtro),
      AdminRepository.countPorContactar(),
    ]);

    // 3. Formatar cartões com pseudónimo, nível de risco e contacto ofuscado
    const alertas = alertasRaw.map((a) => {
      const nivelRisco = a.motivoAlerta.includes("|")
        ? "RISCO_ALTO"
        : "RISCO_MEDIO";

      return {
        id: a.id,
        dataDetecao: a.dataDetecao,
        motivoAlerta: a.motivoAlerta,
        estado: a.estado,
        notaInterna: a.notaInterna,
        contactadoEm: a.contactadoEm,
        nivelRisco,
        cuidador: {
          id: a.cuidador.id,
          pseudonimo:
            a.cuidador.username || `Cuidador #${a.cuidador.id.slice(0, 4)}`,
          contactoOfuscado: ofuscarEmail(a.cuidador.email),
          ultimoRegistoEm: a.cuidador.registosHumor[0]?.dataHora ?? null,
        },
      };
    });

    return NextResponse.json(
      {
        totalPorContactar,
        totalAlertas: alertas.length,
        alertas,
      },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao consultar cuidadores em risco:", error);
    return NextResponse.json(
      { error: "Erro interno ao carregar painel de risco." },
      { status: 500 },
    );
  }
}
