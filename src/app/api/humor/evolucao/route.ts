import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { MoodRepository } from "@/repositories/mood.repository";

/**
 * GET /api/humor/evolucao
 * Query params: ?periodo=week|month|quarter|custom&from=YYYY-MM-DD&to=YYYY-MM-DD
 */
export async function GET(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const periodo = searchParams.get("periodo") ?? "week";
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    const agora = new Date();
    let dataFim = new Date(agora);
    dataFim.setHours(23, 59, 59, 999);

    let dataInicio = new Date(agora);
    dataInicio.setHours(0, 0, 0, 0);

    if (periodo === "custom" && fromParam && toParam) {
      dataInicio = new Date(`${fromParam.slice(0, 10)}T00:00:00.000Z`);
      dataFim = new Date(`${toParam.slice(0, 10)}T23:59:59.999Z`);
    } else if (periodo === "fortnight") {
      dataInicio.setDate(dataInicio.getDate() - 13);
    } else if (periodo === "month") {
      dataInicio.setDate(dataInicio.getDate() - 29);
    } else if (periodo === "two-months") {
      dataInicio.setDate(dataInicio.getDate() - 59);
    } else if (periodo === "quarter") {
      dataInicio.setDate(dataInicio.getDate() - 89);
    } else if (periodo === "half-year") {
      dataInicio.setDate(dataInicio.getDate() - 179);
    } else {
      // Padrão: week (últimos 7 dias)
      dataInicio.setDate(dataInicio.getDate() - 6);
    }

    const registos = await MoodRepository.findByDateRange(
      session.userId,
      dataInicio,
      dataFim
    );

    if (registos.length === 0) {
      return NextResponse.json(
        {
          totalRegistos: 0,
          humorMedio: null,
          stressMedio: null,
          serieGrafico: [],
          diasCriticos: [],
          diasPositivos: [],
          contextosMaisRegistados: [],
          picosStress: 0,
        },
        { status: 200 }
      );
    }

    // Médias globais do período
    const somaHumor = registos.reduce((acc, r) => acc + r.mood, 0);
    const somaStress = registos.reduce((acc, r) => acc + r.stress, 0);
    const humorMedio = Number((somaHumor / registos.length).toFixed(1));
    const stressMedio = Number((somaStress / registos.length).toFixed(1));

    // Contagem de picos de stress (>= 4)
    const picosStress = registos.filter((r) => r.stress >= 4).length;

    // Agrupamento por dia (YYYY-MM-DD) para o gráfico Recharts
    const mapaDias = new Map<
      string,
      {
        data: string;
        somaMood: number;
        somaStress: number;
        count: number;
        registosIds: string[];
      }
    >();

    // Contagem de contextos mais frequentes
    const mapaContextos = new Map<string, number>();

    for (const r of registos) {
      const diaKey = r.recordedAt.toISOString().split("T")[0];
      const atual = mapaDias.get(diaKey) ?? {
        data: diaKey,
        somaMood: 0,
        somaStress: 0,
        count: 0,
        registosIds: [],
      };
      atual.somaMood += r.mood;
      atual.somaStress += r.stress;
      atual.count += 1;
      atual.registosIds.push(r.id);
      mapaDias.set(diaKey, atual);

      for (const ctx of r.contextIds) {
        mapaContextos.set(ctx, (mapaContextos.get(ctx) ?? 0) + 1);
      }
    }

    const serieGrafico = Array.from(mapaDias.values()).map((d) => ({
      data: d.data,
      humor: Number((d.somaMood / d.count).toFixed(1)),
      stress: Number((d.somaStress / d.count).toFixed(1)),
      totalRegistosDia: d.count,
    }));

    // Dias críticos (stress médio >= 4 ou humor médio <= 2)
    const diasCriticos = serieGrafico.filter(
      (d) => d.stress >= 4 || d.humor <= 2
    );

    // Dias mais positivos (humor médio >= 4)
    const diasPositivos = serieGrafico.filter((d) => d.humor >= 4);

    // Ordenar contextos por frequência
    const contextosMaisRegistados = Array.from(mapaContextos.entries())
      .map(([contexto, count]) => ({ contexto, count }))
      .sort((a, b) => b.count - a.count);

    return NextResponse.json(
      {
        periodo,
        dataInicio: dataInicio.toISOString(),
        dataFim: dataFim.toISOString(),
        totalRegistos: registos.length,
        humorMedio,
        stressMedio,
        picosStress,
        serieGrafico,
        diasCriticos,
        diasPositivos,
        contextosMaisRegistados,
      },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao calcular evolução de humor:", error);
    return NextResponse.json(
      { error: "Erro interno ao processar métricas de evolução." },
      { status: 500 }
    );
  }
}