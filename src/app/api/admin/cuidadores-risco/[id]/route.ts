import { unstable_rethrow } from "next/navigation";
import { pontuacaoHumor } from "@/lib/humor";
import { diaLisboa } from "@/lib/datas";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { AdminRepository, ofuscarEmail } from "@/repositories/admin.repository";
import { EstadoAcompanhamento, Role } from "@/generated/prisma/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const ESTADOS_VALIDOS = Object.values(EstadoAcompanhamento);

/**
 * GET /api/admin/cuidadores-risco/[id]
 * Detalhe do cuidador em risco, motivos do alerta, evolução de 14 dias e notas internas
 */
export async function GET(_request: Request, context: RouteContext) {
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

    const { id } = await context.params;
    const alerta = await AdminRepository.findAlertaDetailById(id);

    if (!alerta) {
      return NextResponse.json(
        { error: "Alerta de risco não encontrado." },
        { status: 404 },
      );
    }

    // Agregar evolução diária dos últimos 14 dias
    const mapaDias = new Map<
      string,
      { data: string; somaMood: number; somaStress: number; count: number }
    >();

    for (const r of alerta.cuidador.registosHumor) {
      const diaKey = diaLisboa(r.dataHora);
      const atual = mapaDias.get(diaKey) ?? {
        data: diaKey,
        somaMood: 0,
        somaStress: 0,
        count: 0,
      };
      atual.somaMood += pontuacaoHumor(r.nivel);
      atual.somaStress += r.nivelStress;
      atual.count += 1;
      mapaDias.set(diaKey, atual);
    }

    const evolucao14Dias = Array.from(mapaDias.values()).map((d) => ({
      data: d.data,
      humor: Number((d.somaMood / d.count).toFixed(1)),
      nivelStress: Number((d.somaStress / d.count).toFixed(1)),
    }));

    const nivelRisco = alerta.motivoAlerta.includes("|")
      ? "RISCO_ALTO"
      : "RISCO_MEDIO";

    return NextResponse.json(
      {
        alerta: {
          id: alerta.id,
          dataDetecao: alerta.dataDetecao,
          motivos: alerta.motivoAlerta.split(" | "),
          estado: alerta.estado,
          notaInterna: alerta.notaInterna,
          contactadoEm: alerta.contactadoEm,
          nivelRisco,
          acompanhadoPor: alerta.admin
            ? {
                id: alerta.admin.id,
                email: alerta.admin.email,
              }
            : null,
          cuidador: {
            id: alerta.cuidador.id,
            pseudonimo:
              alerta.cuidador.username ||
              `Cuidador #${alerta.cuidador.id.slice(0, 4)}`,
            contactoOfuscado: ofuscarEmail(alerta.cuidador.email),
            contactoEmail: alerta.cuidador.email,
            pessoasCuidadas: alerta.cuidador.pessoasCuidadas.map((p) => ({
              id: p.id,
              nome: p.nome,
              idade: p.idade,
              sexo: p.sexo,
              doencas: p.doencas,
              problemasFisicos: p.problemasFisicos,
              observacoesFisicas: p.observacoesFisicas,
            })),
          },
          evolucao14Dias,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao obter detalhe do cuidador em risco:", error);
    return NextResponse.json(
      { error: "Erro interno ao carregar detalhe do caso." },
      { status: 500 },
    );
  }
}

/**
 * PATCH /api/admin/cuidadores-risco/[id]
 * Atualiza o estado de acompanhamento (ex.: CONTACTADO) e/ou regista nota interna
 */
export async function PATCH(request: Request, context: RouteContext) {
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

    const { id } = await context.params;
    const existente = await AdminRepository.findAlertaDetailById(id);

    if (!existente) {
      return NextResponse.json(
        { error: "Alerta de risco não encontrado." },
        { status: 404 },
      );
    }

    const body = await request.json();
    const { estado, notaInterna } = body;

    if (
      estado !== undefined &&
      !ESTADOS_VALIDOS.includes(estado as EstadoAcompanhamento)
    ) {
      return NextResponse.json(
        {
          error:
            "Estado inválido. Valores permitidos: PENDENTE, CONTACTADO, EM_ACOMPANHAMENTO, RESOLVIDO.",
        },
        { status: 400 },
      );
    }

    if (notaInterna !== undefined && typeof notaInterna !== "string") {
      return NextResponse.json(
        { error: "A nota interna deve ser texto." },
        { status: 400 },
      );
    }

    const atualizado = await AdminRepository.updateAlertaRisco(id, {
      ...(estado !== undefined && { estado: estado as EstadoAcompanhamento }),
      ...(notaInterna !== undefined && { notaInterna }),
      adminId: session.userId,
    });

    return NextResponse.json(
      {
        message: "Acompanhamento atualizado com sucesso.",
        alerta: atualizado,
      },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao atualizar alerta de risco:", error);
    return NextResponse.json(
      { error: "Erro interno ao atualizar o acompanhamento." },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/admin/cuidadores-risco/[id]
 * Alias para atualização do acompanhamento
 */
export const PUT = PATCH;
