import { unstable_rethrow } from "next/navigation";
import { pontuacaoHumor } from "@/lib/humor";
import { NextResponse } from "next/server";
import { getCuidador } from "@/lib/api-caregiver";
import { MoodRepository } from "@/repositories/mood.repository";
import { diaLisboa, inicioDiaLisboa, fimDiaLisboa } from "@/lib/datas";

/**
 * GET /api/humor/evolucao
 * Query params: ?periodo=week|month|quarter|custom&from=YYYY-MM-DD&to=YYYY-MM-DD
 */
export async function GET(request: Request) {
  try {
    const session = await getCuidador();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const periodo = searchParams.get("periodo") ?? "week";
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    const hoje = diaLisboa(new Date());
    const diasPorPeriodo: Record<string, number> = {
      week: 7,
      fortnight: 14,
      month: 30,
      "two-months": 60,
      quarter: 90,
      "half-year": 180,
    };
    const inicio = new Date(`${hoje}T12:00:00Z`);
    inicio.setUTCDate(inicio.getUTCDate() - (diasPorPeriodo[periodo] ?? 7) + 1);
    if (periodo === "custom" && (!fromParam || !toParam))
      throw new RangeError("Intervalo incompleto.");
    const dataInicio = inicioDiaLisboa(
      periodo === "custom" ? fromParam! : inicio.toISOString().slice(0, 10),
    );
    const dataFim = fimDiaLisboa(periodo === "custom" ? toParam! : hoje);
    if (dataInicio > dataFim) throw new RangeError("Intervalo inválido.");

    const registos = await MoodRepository.findByDateRange(
      session.id,
      dataInicio,
      dataFim,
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
        { status: 200 },
      );
    }

    // Médias globais do período
    const somaHumor = registos.reduce(
      (acc, r) => acc + pontuacaoHumor(r.nivel),
      0,
    );
    const somaStress = registos.reduce((acc, r) => acc + r.nivelStress, 0);
    const humorMedio = Number((somaHumor / registos.length).toFixed(1));
    const stressMedio = Number((somaStress / registos.length).toFixed(1));

    // Contagem de picos de nivelStress (>= 4)
    const picosStress = registos.filter((r) => r.nivelStress >= 4).length;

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
      const diaKey = diaLisboa(r.dataHora);
      const atual = mapaDias.get(diaKey) ?? {
        data: diaKey,
        somaMood: 0,
        somaStress: 0,
        count: 0,
        registosIds: [] as string[],
      };
      atual.somaMood += pontuacaoHumor(r.nivel);
      atual.somaStress += r.nivelStress;
      atual.count += 1;
      atual.registosIds.push(r.id);
      mapaDias.set(diaKey, atual);

      for (const ctx of r.tagsContexto) {
        mapaContextos.set(ctx, (mapaContextos.get(ctx) ?? 0) + 1);
      }
    }

    const serieGrafico = Array.from(mapaDias.values()).map((d) => ({
      data: d.data,
      humor: Number((d.somaMood / d.count).toFixed(1)),
      nivelStress: Number((d.somaStress / d.count).toFixed(1)),
      totalRegistosDia: d.count,
    }));

    // Dias críticos (nivelStress médio >= 4 ou humor médio <= 2)
    const diasCriticos = serieGrafico.filter(
      (d) => d.nivelStress >= 4 || d.humor <= 2,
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
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof RangeError)
      return NextResponse.json(
        { error: "Intervalo de datas inválido." },
        { status: 400 },
      );
    console.error("Erro ao calcular evolução de humor:", error);
    return NextResponse.json(
      { error: "Erro interno ao processar métricas de evolução." },
      { status: 500 },
    );
  }
}
