import { unstable_rethrow } from "next/navigation";
import { validarProblemasFisicos } from "@/lib/problemas-fisicos";
import { NextResponse } from "next/server";
import { getCuidador } from "@/lib/api-caregiver";
import { PessoaCuidadaRepository } from "@/repositories/dependent.repository";
import { Sexo } from "@/generated/prisma/client";

const VALID_SEXOS = Object.values(Sexo);

/**
 * GET /api/dependentes
 * Lista todas as pessoas cuidadas associadas ao cuidador autenticado
 */
export async function GET() {
  try {
    const session = await getCuidador();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const dependentes = await PessoaCuidadaRepository.findAllByCuidador(
      session.id,
    );

    return NextResponse.json({ dependentes }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao listar pessoas cuidadas:", error);
    return NextResponse.json(
      { error: "Erro interno ao obter lista de pessoas cuidadas." },
      { status: 500 },
    );
  }
}

/**
 * POST /api/dependentes
 * Regista uma nova pessoa cuidada (dados básicos, zonas anatómicas e doenças)
 */
export async function POST(request: Request) {
  try {
    const session = await getCuidador();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json();
    const { nome, idade, sexo, doencas, problemasFisicos, observacoesFisicas } =
      body;

    // Validação dos dados básicos obrigatórios (Passo 1 do assistente)
    if (!nome || typeof nome !== "string" || nome.trim().length < 2) {
      return NextResponse.json(
        {
          error:
            "O nome da pessoa cuidada é obrigatório (mínimo 2 caracteres).",
        },
        { status: 400 },
      );
    }

    const idadeNum = Number(idade);
    if (!Number.isInteger(idadeNum) || idadeNum < 0 || idadeNum > 130) {
      return NextResponse.json(
        { error: "Indique uma idade válida entre 0 e 130 anos." },
        { status: 400 },
      );
    }

    if (!sexo || !VALID_SEXOS.includes(sexo as Sexo)) {
      return NextResponse.json(
        { error: "Selecione um sexo válido (FEMININO, MASCULINO ou OUTRO)." },
        { status: 400 },
      );
    }

    // Normalizar arrays opcionais (Passos 2 e 3: Silhueta e Doenças)
    const doencasList = Array.isArray(doencas)
      ? doencas.filter(
          (d): d is string => typeof d === "string" && d.trim() !== "",
        )
      : [];

    if (
      problemasFisicos !== undefined &&
      !validarProblemasFisicos(problemasFisicos)
    ) {
      return NextResponse.json(
        { error: "Problemas físicos inválidos ou zonas repetidas." },
        { status: 400 },
      );
    }
    // Persistir na base de dados
    const novaPessoa = await PessoaCuidadaRepository.create({
      nome,
      idade: idadeNum,
      sexo: sexo as Sexo,
      doencas: doencasList,
      problemasFisicos: problemasFisicos ?? [],
      observacoesFisicas:
        typeof observacoesFisicas === "string" ? observacoesFisicas : null,
      cuidadorId: session.id,
    });

    return NextResponse.json(
      {
        message: "Pessoa cuidada adicionada com sucesso.",
        dependente: novaPessoa,
      },
      { status: 201 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao criar pessoa cuidada:", error);
    return NextResponse.json(
      { error: "Erro interno ao guardar os dados da pessoa cuidada." },
      { status: 500 },
    );
  }
}
