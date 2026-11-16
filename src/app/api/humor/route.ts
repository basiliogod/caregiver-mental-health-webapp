import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { MoodRepository } from "@/repositories/mood.repository";

/**
 * GET /api/humor
 * Lista o histórico de registos com pesquisa, filtros e ordenação
 * Query params: ?search=...&filtro=todos|humor_baixo|stress_elevado|este_mes&contexto=...&ordem=desc|asc
 */
export async function GET(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search =
      searchParams.get("search") ?? searchParams.get("query") ?? undefined;
    const filtroParam = searchParams.get("filtro") ?? "todos";
    const contexto =
      searchParams.get("contexto") ?? searchParams.get("context") ?? undefined;
    const ordemParam =
      searchParams.get("ordem") === "asc" || searchParams.get("order") === "asc"
        ? "asc"
        : "desc";

    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const from = fromParam ? new Date(`${fromParam.slice(0, 10)}T00:00:00.000Z`) : undefined;
    const to = toParam ? new Date(`${toParam.slice(0, 10)}T23:59:59.999Z`) : undefined;

    const lowMood = searchParams.get("lowMood") === "true";
    const highStress = searchParams.get("highStress") === "true";

    const moodParam = searchParams.get("mood");
    const mood = moodParam ? Number(moodParam) : undefined;

    const stressParam = searchParams.get("stress");
    const stress = stressParam ? Number(stressParam) : undefined;

    const filtrosValidos = [
      "todos",
      "humor_baixo",
      "stress_elevado",
      "este_mes",
    ] as const;
    const filtro = filtrosValidos.includes(
      filtroParam as (typeof filtrosValidos)[number]
    )
      ? (filtroParam as (typeof filtrosValidos)[number])
      : "todos";

    const registos = await MoodRepository.findHistorico({
      cuidadorId: session.userId,
      search,
      filtro,
      contexto,
      from,
      to,
      mood,
      stress,
      lowMood,
      highStress,
      ordem: ordemParam,
    });

    return NextResponse.json({ registos, entries: registos }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao listar histórico de humor:", error);
    return NextResponse.json(
      { error: "Erro interno ao carregar o histórico de registos." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/humor
 * Regista o check-in diário em 3 passos: humor (1-5), stress (1-5), contextos e nota opcional
 */
export async function POST(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json();
    const { mood, stress, contextIds, note, recordedAt } = body;

    const moodNum = Number(mood);
    const stressNum = Number(stress);

    if (!Number.isInteger(moodNum) || moodNum < 1 || moodNum > 5) {
      return NextResponse.json(
        { error: "O nível de humor deve ser um valor inteiro entre 1 e 5." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(stressNum) || stressNum < 1 || stressNum > 5) {
      return NextResponse.json(
        { error: "O nível de stress deve ser um valor inteiro entre 1 e 5." },
        { status: 400 }
      );
    }

    const contextosLimpos = Array.isArray(contextIds)
      ? contextIds.filter(
          (c): c is string => typeof c === "string" && c.trim() !== ""
        )
      : [];

    const dataRegisto = recordedAt ? new Date(recordedAt) : undefined;

    const novoRegisto = await MoodRepository.create({
      cuidadorId: session.userId,
      mood: moodNum,
      stress: stressNum,
      contextIds: contextosLimpos,
      note: typeof note === "string" ? note : "",
      ...(dataRegisto && !isNaN(dataRegisto.getTime()) && { recordedAt: dataRegisto }),
    });

    // Sugerir micropausa se o stress for elevado (>= 4) ou humor baixo (<= 2)
    const sugerirMicropausa = stressNum >= 4 || moodNum <= 2;

    return NextResponse.json(
      {
        message: "Registo guardado com sucesso.",
        registo: novoRegisto,
        entry: novoRegisto,
        sugerirMicropausa,
      },
      { status: 201 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao guardar registo de humor:", error);
    return NextResponse.json(
      { error: "Não foi possível guardar o registo. Tente novamente." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/humor
 * Elimina todo o histórico de registos de humor do cuidador
 */
export async function DELETE() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    await MoodRepository.deleteAllByCuidador(session.userId);

    return NextResponse.json(
      { message: "Todo o histórico de registos emocionais foi eliminado." },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao limpar histórico de humor:", error);
    return NextResponse.json(
      { error: "Erro interno ao limpar o histórico." },
      { status: 500 }
    );
  }
}