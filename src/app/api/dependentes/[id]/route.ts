import { unstable_rethrow } from "next/navigation";
import { validarProblemasFisicos } from "@/lib/problemas-fisicos";
import { NextResponse } from "next/server";
import { getCuidador } from "@/lib/api-caregiver";
import { PessoaCuidadaRepository } from "@/repositories/dependent.repository";
import { Sexo } from "@/generated/prisma/client";

const VALID_SEXOS = Object.values(Sexo);

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/dependentes/[id]
 * Devolve os detalhes de um dependente específico
 */
export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await getCuidador();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;

    const dependente = await PessoaCuidadaRepository.findById(id);
    if (!dependente) {
      return NextResponse.json(
        { error: "Pessoa cuidada não encontrada." },
        { status: 404 },
      );
    }

    if (dependente.cuidadorId !== session.id) {
      return NextResponse.json(
        { error: "Sem permissão para consultar este perfil." },
        { status: 403 },
      );
    }

    return NextResponse.json({ dependente }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao obter pessoa cuidada:", error);
    return NextResponse.json(
      { error: "Erro interno ao obter os dados do dependente." },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/dependentes/[id]
 * Atualiza os dados clínicos ou demográficos de uma pessoa cuidada
 */
export async function PUT(request: Request, context: RouteContext) {
  try {
    const session = await getCuidador();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;

    // Verificar existência e posse do registo
    const existente = await PessoaCuidadaRepository.findById(id);
    if (!existente) {
      return NextResponse.json(
        { error: "Pessoa cuidada não encontrada." },
        { status: 404 },
      );
    }

    if (existente.cuidadorId !== session.id) {
      return NextResponse.json(
        { error: "Sem permissão para editar este perfil." },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { nome, idade, sexo, doencas, problemasFisicos, observacoesFisicas } =
      body;

    // Validar campos enviados
    if (
      nome !== undefined &&
      (typeof nome !== "string" || nome.trim().length < 2)
    ) {
      return NextResponse.json(
        { error: "O nome deve conter pelo menos 2 caracteres." },
        { status: 400 },
      );
    }

    let idadeNum: number | undefined = undefined;
    if (idade !== undefined) {
      idadeNum = Number(idade);
      if (!Number.isInteger(idadeNum) || idadeNum < 0 || idadeNum > 130) {
        return NextResponse.json(
          { error: "Indique uma idade válida entre 0 e 130 anos." },
          { status: 400 },
        );
      }
    }

    if (sexo !== undefined && !VALID_SEXOS.includes(sexo as Sexo)) {
      return NextResponse.json({ error: "Sexo inválido." }, { status: 400 });
    }

    if (
      problemasFisicos !== undefined &&
      !validarProblemasFisicos(problemasFisicos)
    ) {
      return NextResponse.json(
        { error: "Problemas físicos inválidos ou zonas repetidas." },
        { status: 400 },
      );
    }
    // Atualizar registo
    const atualizado = await PessoaCuidadaRepository.update(id, {
      ...(nome !== undefined && { nome }),
      ...(idadeNum !== undefined && { idade: idadeNum }),
      ...(sexo !== undefined && { sexo: sexo as Sexo }),
      ...(Array.isArray(doencas) && {
        doencas: doencas.filter(
          (d): d is string => typeof d === "string" && d.trim() !== "",
        ),
      }),
      ...(problemasFisicos !== undefined && { problemasFisicos }),
      ...(observacoesFisicas !== undefined && {
        observacoesFisicas:
          typeof observacoesFisicas === "string" ? observacoesFisicas : null,
      }),
    });

    return NextResponse.json(
      {
        message: "Perfil atualizado com sucesso.",
        dependente: atualizado,
      },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao atualizar pessoa cuidada:", error);
    return NextResponse.json(
      { error: "Erro interno ao atualizar o perfil." },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/dependentes/[id]
 * Elimina um perfil de pessoa cuidada
 */
export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await getCuidador();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;

    const existente = await PessoaCuidadaRepository.findById(id);
    if (!existente) {
      return NextResponse.json(
        { error: "Pessoa cuidada não encontrada." },
        { status: 404 },
      );
    }

    if (existente.cuidadorId !== session.id) {
      return NextResponse.json(
        { error: "Sem permissão para eliminar este perfil." },
        { status: 403 },
      );
    }

    await PessoaCuidadaRepository.deleteById(id);

    return NextResponse.json(
      { message: "Pessoa cuidada removida com sucesso." },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao remover pessoa cuidada:", error);
    return NextResponse.json(
      { error: "Erro interno ao remover o perfil." },
      { status: 500 },
    );
  }
}
