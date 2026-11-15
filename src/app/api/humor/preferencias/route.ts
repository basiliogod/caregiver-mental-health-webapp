import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { MoodRepository } from "@/repositories/mood.repository";

const PERIODOS_PERMITIDOS = [
  "week",
  "fortnight",
  "month",
  "two-months",
  "quarter",
  "half-year",
];

/**
 * GET /api/humor/preferencias
 * Consulta os 3 períodos de análise favoritos do cuidador
 */
export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const preferenciasPeriodos = await MoodRepository.getPreferenciasPeriodos(
      session.userId
    );

    return NextResponse.json(
      { preferenciasPeriodos, preferences: preferenciasPeriodos },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao obter preferências de períodos:", error);
    return NextResponse.json(
      { error: "Erro interno ao consultar preferências." },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/humor/preferencias
 * Guarda os 3 períodos de análise favoritos do cuidador
 */
export async function PUT(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json();
    const periodos = body.preferenciasPeriodos ?? body.preferences;

    if (!Array.isArray(periodos)) {
      return NextResponse.json(
        { error: "O campo preferenciasPeriodos deve ser uma lista." },
        { status: 400 }
      );
    }

    const validos = periodos.filter(
      (p): p is string =>
        typeof p === "string" && PERIODOS_PERMITIDOS.includes(p)
    );

    const unicos = Array.from(new Set(validos));

    if (unicos.length !== 3) {
      return NextResponse.json(
        {
          error:
            "Deves selecionar exatamente 3 períodos distintos (opções: week, fortnight, month, two-months, quarter, half-year).",
        },
        { status: 400 }
      );
    }

    const atualizados = await MoodRepository.updatePreferenciasPeriodos(
      session.userId,
      unicos
    );

    return NextResponse.json(
      {
        message: "Preferências de visualização guardadas.",
        preferenciasPeriodos: atualizados,
        preferences: atualizados,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao atualizar preferências de períodos:", error);
    return NextResponse.json(
      { error: "Erro interno ao guardar preferências." },
      { status: 500 }
    );
  }
}