import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { ResourceRepository } from "@/repositories/resource.repository";
import { CategoriaRecurso, Role } from "@/generated/prisma/client";

const CATEGORIAS_VALIDAS = Object.values(CategoriaRecurso);

/**
 * Normaliza e mapeia o identificador da categoria (suporta minúsculas, hífens e rótulos do Figma)
 */
function parseCategoria(
  cat?: string | null,
): CategoriaRecurso | null | "INVALIDO" {
  if (
    !cat ||
    cat.trim() === "" ||
    cat.toUpperCase() === "TODOS" ||
    cat.toUpperCase() === "ALL"
  ) {
    return null;
  }
  const limpo = cat.trim().toUpperCase().replace(/-/g, "_");

  if (CATEGORIAS_VALIDAS.includes(limpo as CategoriaRecurso)) {
    return limpo as CategoriaRecurso;
  }

  // Aliases amigáveis do protótipo
  if (limpo === "APOIO_DOMICILIARIO") return CategoriaRecurso.SERVICO_SOCIAL;
  if (limpo === "ASSOCIACOES_LOCAIS")
    return CategoriaRecurso.ASSOCIACAO_CUIDADORES;
  if (limpo === "EMERGENCIA" || limpo === "LINHAS_EMERGENCIA")
    return CategoriaRecurso.LINHA_EMERGENCIA;

  return "INVALIDO";
}

/**
 * GET /api/recursos
 * Query params: ?search=...&categoria=...&gratuito=true|false
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search =
      searchParams.get("search") ?? searchParams.get("query") ?? undefined;
    const categoriaParam = searchParams.get("categoria");
    const gratuitoParam = searchParams.get("gratuito");

    const catParsed = parseCategoria(categoriaParam);
    if (catParsed === "INVALIDO") {
      return NextResponse.json(
        {
          error:
            "Categoria de recurso inválida. Valores permitidos: APOIO_PSICOLOGICO, ASSOCIACAO_CUIDADORES, SERVICO_SOCIAL, LINHA_EMERGENCIA.",
        },
        { status: 400 },
      );
    }

    const gratuito =
      gratuitoParam === "true"
        ? true
        : gratuitoParam === "false"
          ? false
          : undefined;

    const recursos = await ResourceRepository.findAll({
      search,
      categoria: catParsed ?? undefined,
      gratuito,
    });

    return NextResponse.json(
      {
        total: recursos.length,
        recursos,
      },
      { status: 200 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao listar recursos:", error);
    return NextResponse.json(
      { error: "Erro interno ao carregar o diretório de recursos." },
      { status: 500 },
    );
  }
}

/**
 * POST /api/recursos
 * Cria um novo recurso de apoio (restrito a Role.ADMINISTRADOR)
 */
export async function POST(request: Request) {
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

    // Validação dos campos obrigatórios do formulário administrativo
    if (!nome || typeof nome !== "string" || nome.trim().length < 2) {
      return NextResponse.json(
        { error: "O nome da entidade é obrigatório (mínimo 2 caracteres)." },
        { status: 400 },
      );
    }

    const catParsed = parseCategoria(
      typeof categoria === "string" ? categoria : null,
    );
    if (!catParsed || catParsed === "INVALIDO") {
      return NextResponse.json(
        {
          error:
            "Selecione uma área de intervenção/categoria válida (APOIO_PSICOLOGICO, ASSOCIACAO_CUIDADORES, SERVICO_SOCIAL, LINHA_EMERGENCIA).",
        },
        { status: 400 },
      );
    }

    if (
      !contactoTelefonico ||
      typeof contactoTelefonico !== "string" ||
      contactoTelefonico.trim().length < 3
    ) {
      return NextResponse.json(
        { error: "O contacto telefónico é obrigatório e deve ser válido." },
        { status: 400 },
      );
    }

    if (
      !descricao ||
      typeof descricao !== "string" ||
      descricao.trim().length < 5
    ) {
      return NextResponse.json(
        { error: "Indique uma descrição ou horário de atendimento válido." },
        { status: 400 },
      );
    }

    if (
      typeof horario !== "string" ||
      !horario.trim() ||
      typeof localizacao !== "string" ||
      !localizacao.trim()
    ) {
      return NextResponse.json(
        { error: "Horário e localização são obrigatórios." },
        { status: 400 },
      );
    }
    const novoRecurso = await ResourceRepository.create({
      nome,
      categoria: catParsed,
      contactoTelefonico,
      localizacao: typeof localizacao === "string" ? localizacao : null,
      descricao,
      horario,
      gratuito: typeof gratuito === "boolean" ? gratuito : true,
      adminId: session.userId,
    });

    return NextResponse.json(
      {
        message: "Recurso guardado com sucesso.",
        recurso: novoRecurso,
      },
      { status: 201 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao criar recurso:", error);
    return NextResponse.json(
      { error: "Erro interno ao guardar o recurso." },
      { status: 500 },
    );
  }
}
