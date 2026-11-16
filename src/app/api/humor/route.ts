import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCuidador } from "@/lib/api-caregiver";
import { ContextoHumor } from "@/generated/prisma/enums";
import { NIVEIS_HUMOR } from "@/lib/humor";
import { MoodRepository } from "@/repositories/mood.repository";
import { inicioDiaLisboa, fimDiaLisboa } from "@/lib/datas";

/**
 * GET /api/humor
 * Lista o histórico de registos com pesquisa, filtros e ordenação
 * Query params: ?search=...&filtro=todos|humor_baixo|stress_elevado|este_mes&contexto=...&ordem=desc|asc
 */
export async function GET(request: Request) {
  try {
    const session = await getCuidador();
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
    const from = fromParam ? inicioDiaLisboa(fromParam) : undefined;
    const to = toParam ? fimDiaLisboa(toParam) : undefined;

    const lowMood = searchParams.get("lowMood") === "true";
    const highStress = searchParams.get("highStress") === "true";

    const moodParam = searchParams.get("nivel");
    const nivel = moodParam ? Number(moodParam) : undefined;

    const stressParam = searchParams.get("nivelStress");
    const nivelStress = stressParam ? Number(stressParam) : undefined;

    if (
      (nivel !== undefined &&
        (!Number.isInteger(nivel) || nivel < 1 || nivel > 5)) ||
      (nivelStress !== undefined &&
        (!Number.isInteger(nivelStress) ||
          nivelStress < 1 ||
          nivelStress > 5)) ||
      (from && !Number.isFinite(from.getTime())) ||
      (to && !Number.isFinite(to.getTime())) ||
      (from && to && from > to) ||
      (contexto &&
        !Object.values(ContextoHumor).includes(contexto as ContextoHumor))
    ) {
      return NextResponse.json(
        { error: "Filtros inválidos." },
        { status: 400 },
      );
    }
    const filtrosValidos = [
      "todos",
      "humor_baixo",
      "stress_elevado",
      "este_mes",
    ] as const;
    const filtro = filtrosValidos.includes(
      filtroParam as (typeof filtrosValidos)[number],
    )
      ? (filtroParam as (typeof filtrosValidos)[number])
      : "todos";

    const registos = await MoodRepository.findHistorico({
      cuidadorId: session.id,
      search,
      filtro,
      contexto,
      from,
      to,
      nivel,
      nivelStress,
      lowMood,
      highStress,
      ordem: ordemParam,
    });

    return NextResponse.json({ registos, entries: registos }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RangeError)
      return NextResponse.json({ error: "Data inválida." }, { status: 400 });
    console.error("Erro ao listar histórico de humor:", error);
    return NextResponse.json(
      { error: "Erro interno ao carregar o histórico de registos." },
      { status: 500 },
    );
  }
}

/**
 * POST /api/humor
 * Regista o check-in diário em 3 passos: humor (1-5), nivelStress (1-5), contextos e nota opcional
 */
export async function POST(request: Request) {
  try {
    const session = await getCuidador();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json();
    const { nivel, nivelStress, tagsContexto, notasOpcionais, dataHora } = body;

    const moodNum =
      typeof nivel === "string"
        ? NIVEIS_HUMOR.indexOf(nivel as (typeof NIVEIS_HUMOR)[number]) + 1
        : 0;
    const stressNum = Number(nivelStress);

    if (!Number.isInteger(moodNum) || moodNum < 1 || moodNum > 5) {
      return NextResponse.json(
        { error: "O nível de humor deve ser um dos valores de NivelHumor." },
        { status: 400 },
      );
    }

    if (!Number.isInteger(stressNum) || stressNum < 1 || stressNum > 5) {
      return NextResponse.json(
        { error: "O nível de stress deve ser um valor inteiro entre 1 e 5." },
        { status: 400 },
      );
    }

    if (
      !Array.isArray(tagsContexto) ||
      !tagsContexto.every(
        (c: unknown) =>
          typeof c === "string" &&
          Object.values(ContextoHumor).includes(c as ContextoHumor),
      ) ||
      new Set(tagsContexto).size !== tagsContexto.length
    ) {
      return NextResponse.json(
        { error: "Contextos inválidos ou repetidos." },
        { status: 400 },
      );
    }
    if (notasOpcionais != null && typeof notasOpcionais !== "string") {
      return NextResponse.json(
        { error: "A nota deve ser texto." },
        { status: 400 },
      );
    }
    const dataRegisto = dataHora === undefined ? undefined : new Date(dataHora);
    if (dataRegisto && !Number.isFinite(dataRegisto.getTime())) {
      return NextResponse.json({ error: "Data inválida." }, { status: 400 });
    }
    const novoRegisto = await MoodRepository.create({
      cuidadorId: session.id,
      nivel: NIVEIS_HUMOR[moodNum - 1],
      nivelStress: stressNum,
      tagsContexto: tagsContexto as ContextoHumor[],
      notasOpcionais: typeof notasOpcionais === "string" ? notasOpcionais : "",
      ...(dataRegisto &&
        !isNaN(dataRegisto.getTime()) && { dataHora: dataRegisto }),
    });

    // Sugerir micropausa se o nivelStress for elevado (>= 4) ou humor baixo (<= 2)
    const sugerirMicropausa = stressNum >= 4 || moodNum <= 2;

    return NextResponse.json(
      {
        message: "Registo guardado com sucesso.",
        registo: novoRegisto,
        entry: novoRegisto,
        sugerirMicropausa,
      },
      { status: 201 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao guardar registo de humor:", error);
    return NextResponse.json(
      { error: "Não foi possível guardar o registo. Tente novamente." },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/humor
 * Elimina todo o histórico de registos de humor do cuidador
 */
export async function DELETE() {
  try {
    const session = await getCuidador();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    await MoodRepository.deleteAllByCuidador(session.id);

    return NextResponse.json(
      { message: "Todo o histórico de registos emocionais foi eliminado." },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao limpar histórico de humor:", error);
    return NextResponse.json(
      { error: "Erro interno ao limpar o histórico." },
      { status: 500 },
    );
  }
}
