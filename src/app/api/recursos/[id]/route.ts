import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { ResourceRepository } from "@/repositories/resource.repository";
import { CategoriaRecurso, Role } from "@/generated/prisma/client";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const CATEGORIAS_VALIDAS = Object.values(CategoriaRecurso);

function parseCategoria(
  cat?: string | null,
): CategoriaRecurso | null | "INVALIDO" {
  if (!cat || cat.trim() === "") return null;
  const limpo = cat.trim().toUpperCase().replace(/-/g, "_");
  if (CATEGORIAS_VALIDAS.includes(limpo as CategoriaRecurso)) {
    return limpo as CategoriaRecurso;
  }
  if (limpo === "APOIO_DOMICILIARIO") return CategoriaRecurso.SERVICO_SOCIAL;
  if (limpo === "ASSOCIACOES_LOCAIS")
    return CategoriaRecurso.ASSOCIACAO_CUIDADORES;
  if (limpo === "EMERGENCIA" || limpo === "LINHAS_EMERGENCIA")
    return CategoriaRecurso.LINHA_EMERGENCIA;
  return "INVALIDO";
}

/**
 * GET /api/recursos/[id]
 * Devolve os detalhes de um recurso específico
 */
export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const recurso = await ResourceRepository.findById(id);

    if (!recurso) {
      return NextResponse.json(
        { error: "Recurso não encontrado." },
        { status: 404 },
      );
    }

    return NextResponse.json({ recurso }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao obter detalhe do recurso:", error);
    return NextResponse.json(
      { error: "Erro interno ao carregar o recurso." },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/recursos/[id]
 * Edita um recurso existente (restrito a Role.ADMINISTRADOR)
 */
export async function PUT(request: Request, context: RouteContext) {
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
    const existente = await ResourceRepository.findById(id);

    if (!existente) {
      return NextResponse.json(
        { error: "Recurso não encontrado." },
        { status: 404 },
      );
    }

    const body = await request.json();
    const {
      nome,
      categoria,
      contactoTelefonico,
      localizacao,
      horario,
      descricao,
      gratuito,
    } = body;

    if (
      nome !== undefined &&
      (typeof nome !== "string" || nome.trim().length < 2)
    ) {
      return NextResponse.json(
        { error: "O nome da entidade deve conter pelo menos 2 caracteres." },
        { status: 400 },
      );
    }

    let categoriaFinal: CategoriaRecurso | undefined = undefined;
    if (categoria !== undefined) {
      const catParsed = parseCategoria(
        typeof categoria === "string" ? categoria : null,
      );
      if (!catParsed || catParsed === "INVALIDO") {
        return NextResponse.json(
          { error: "Categoria de recurso inválida." },
          { status: 400 },
        );
      }
      categoriaFinal = catParsed;
    }

    if (
      contactoTelefonico !== undefined &&
      (typeof contactoTelefonico !== "string" ||
        contactoTelefonico.trim().length < 3)
    ) {
      return NextResponse.json(
        { error: "Número de telefone inválido." },
        { status: 400 },
      );
    }

    if (
      descricao !== undefined &&
      (typeof descricao !== "string" || descricao.trim().length < 5)
    ) {
      return NextResponse.json(
        { error: "Descrição inválida." },
        { status: 400 },
      );
    }

    if (
      (horario !== undefined &&
        (typeof horario !== "string" || !horario.trim())) ||
      (localizacao !== undefined &&
        (typeof localizacao !== "string" || !localizacao.trim())) ||
      (request.method === "PUT" &&
        (typeof horario !== "string" ||
          !horario.trim() ||
          typeof localizacao !== "string" ||
          !localizacao.trim()))
    ) {
      return NextResponse.json(
        { error: "Horário e localização são obrigatórios na edição completa." },
        { status: 400 },
      );
    }
    const atualizado = await ResourceRepository.update(id, {
      ...(nome !== undefined && { nome }),
      ...(categoriaFinal !== undefined && { categoria: categoriaFinal }),
      ...(contactoTelefonico !== undefined && { contactoTelefonico }),
      ...(localizacao !== undefined && {
        localizacao: typeof localizacao === "string" ? localizacao : null,
      }),
      ...(horario !== undefined && { horario }),
      ...(descricao !== undefined && { descricao }),
      ...(typeof gratuito === "boolean" && { gratuito }),
    });

    return NextResponse.json(
      {
        message: "Recurso atualizado com sucesso.",
        recurso: atualizado,
      },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao atualizar recurso:", error);
    return NextResponse.json(
      { error: "Erro interno ao atualizar o recurso." },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/recursos/[id]
 * Remove um recurso do diretório (restrito a Role.ADMINISTRADOR)
 */
export async function DELETE(_request: Request, context: RouteContext) {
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
    const existente = await ResourceRepository.findById(id);

    if (!existente) {
      return NextResponse.json(
        { error: "Recurso não encontrado." },
        { status: 404 },
      );
    }

    await ResourceRepository.deleteById(id);

    return NextResponse.json(
      { message: "Recurso removido com sucesso." },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao remover recurso:", error);
    return NextResponse.json(
      { error: "Erro interno ao remover o recurso." },
      { status: 500 },
    );
  }
}

/**
 * PATCH /api/recursos/[id]
 * Alias para edição parcial do recurso
 */
export const PATCH = PUT;
