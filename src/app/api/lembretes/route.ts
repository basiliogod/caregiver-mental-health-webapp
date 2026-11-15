import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { ReminderRepository } from "@/repositories/reminder.repository";

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

type TipoFrequencia = "diaria" | "dias_uteis" | "personalizada";

function inferirTipoFrequencia(dias: number[]): TipoFrequencia {
  const ordenados = [...new Set(dias)].sort((a, b) => a - b);
  if (
    ordenados.length === 7 &&
    ordenados.every((v, idx) => v === idx)
  ) {
    return "diaria";
  }
  if (
    ordenados.length === 5 &&
    ordenados.join(",") === "1,2,3,4,5"
  ) {
    return "dias_uteis";
  }
  return "personalizada";
}

function formatarRespostaLembrete(config: {
  id: string | null;
  ativo: boolean;
  frequenciaDias: number[];
  horario: string;
}) {
  const partesHorario = config.horario
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);

  const freqTipo = inferirTipoFrequencia(config.frequenciaDias);

  const nomesDias = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const rotuloDias =
    freqTipo === "diaria"
      ? "Diária"
      : freqTipo === "dias_uteis"
        ? "Dias úteis"
        : config.frequenciaDias.map((d) => nomesDias[d] ?? d).join(", ");

  const horariosRotulo = partesHorario.join(" e ");
  const descricaoFormatada = config.ativo
    ? `${rotuloDias} · ${horariosRotulo}`
    : `${rotuloDias} · ${horariosRotulo} (Silenciado)`;

  return {
    id: config.id,
    titulo: "Pausa de 2 minutos",
    ativo: config.ativo,
    frequencia: freqTipo,
    frequenciaDias: config.frequenciaDias,
    horario1: partesHorario[0] ?? "10:30",
    horario2: partesHorario[1] ?? null,
    horarios: partesHorario,
    descricaoFormatada,
  };
}

/**
 * GET /api/lembretes
 * Obtém a configuração atual de lembretes do cuidador 
 */
export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const config = await ReminderRepository.findByCuidador(session.userId);

    // Se ainda não existe registo na BD, devolve valores padrão para o ecrã
    if (!config) {
      return NextResponse.json(
        {
          lembrete: {
            id: null,
            titulo: "Pausa de 2 minutos",
            ativo: false,
            frequencia: "diaria",
            frequenciaDias: [0, 1, 2, 3, 4, 5, 6],
            horario1: "10:30",
            horario2: "16:00",
            horarios: ["10:30", "16:00"],
            descricaoFormatada: "Diária · 10:30 e 16:00 (Inativo)",
          },
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      { lembrete: formatarRespostaLembrete(config) },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao obter configuração de lembretes:", error);
    return NextResponse.json(
      { error: "Erro interno ao carregar os lembretes." },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/lembretes
 * Ativa/desativa lembretes e define frequência e horários das pausas
 */
export async function PUT(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const configAtual = await ReminderRepository.findByCuidador(session.userId);
    const body = await request.json();
    const {
      ativo,
      frequencia,
      frequenciaDias,
      horario1,
      horario2,
    } = body;

    if (typeof ativo !== "boolean") {
      return NextResponse.json(
        { error: "O campo 'ativo' (booleano) é obrigatório." },
        { status: 400 }
      );
    }

    // Determinar array de dias da semana (0 = Domingo ... 6 = Sábado)
    const diasInput = frequenciaDias ?? body.dias ?? body.diasSemana;
    let diasFinais: number[] = configAtual ? configAtual.frequenciaDias : [0, 1, 2, 3, 4, 5, 6];

    if (frequencia === "diaria") {
      diasFinais = [0, 1, 2, 3, 4, 5, 6];
    } else if (frequencia === "dias_uteis") {
      diasFinais = [1, 2, 3, 4, 5];
    } else if (Array.isArray(diasInput)) {
      const validos = [...new Set(diasInput)]
        .map(Number)
        .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        .sort((a, b) => a - b);

      if (validos.length === 0) {
        return NextResponse.json(
          { error: "Selecione pelo menos um dia da semana (0 a 6)." },
          { status: 400 }
        );
      }
      diasFinais = validos;
    } else if (frequencia !== undefined) {
      return NextResponse.json(
        {
          error:
            "Frequência inválida. Use 'diaria', 'dias_uteis' ou envie o array 'frequenciaDias'.",
        },
        { status: 400 }
      );
    }

    // Determinar e validar horários no formato HH:MM
    const partesHorarioAtual = configAtual?.horario.split(",").map((h) => h.trim()) ?? [];
    const h1Bruto = horario1 ?? (Array.isArray(body.horarios) ? body.horarios[0] : undefined);
    const h1 = typeof h1Bruto === "string" && h1Bruto.trim() !== ""
      ? h1Bruto.trim()
      : (partesHorarioAtual[0] ?? "10:30");

    if (!TIME_REGEX.test(h1)) {
      return NextResponse.json(
        { error: "O Horário 1 deve estar no formato válido HH:MM (ex.: 10:30)." },
        { status: 400 }
      );
    }

    const horariosLista = [h1];

    const h2Bruto = horario2 ?? (Array.isArray(body.horarios) ? body.horarios[1] : undefined);
    const h2 = typeof h2Bruto === "string" && h2Bruto.trim() !== ""
      ? h2Bruto.trim()
      : (body.horario2 === null ? null : (horario1 ? null : partesHorarioAtual[1] ?? null));

    if (h2 && typeof h2 === "string") {
      if (!TIME_REGEX.test(h2)) {
        return NextResponse.json(
          { error: "O Horário 2 deve estar no formato válido HH:MM (ex.: 16:00)." },
          { status: 400 }
        );
      }
      if (h2 !== h1) {
        horariosLista.push(h2);
      }
    }

    // Persistir configuração
    const atualizado = await ReminderRepository.upsert({
      cuidadorId: session.userId,
      ativo,
      frequenciaDias: diasFinais,
      horario: horariosLista.join(","),
    });

    return NextResponse.json(
      {
        message: ativo
          ? "Lembretes guardados com sucesso."
          : "Lembretes silenciados.",
        lembrete: formatarRespostaLembrete(atualizado),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao guardar configuração de lembretes:", error);
    return NextResponse.json(
      { error: "Erro interno ao guardar os lembretes." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/lembretes
 * Elimina a configuração de lembretes do cuidador (Botão "Eliminar lembrete")
 */
export async function DELETE() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    await ReminderRepository.deleteByCuidador(session.userId);

    return NextResponse.json(
      { message: "Lembrete eliminado com sucesso." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao eliminar lembretes:", error);
    return NextResponse.json(
      { error: "Erro interno ao eliminar o lembrete." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/lembretes
 * Alias para criação do novo lembrete
 */
export const POST = PUT;
