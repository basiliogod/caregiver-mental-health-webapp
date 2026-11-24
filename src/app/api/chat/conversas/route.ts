import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getCuidador } from "@/lib/api-caregiver";
import { ChatRepository } from "@/repositories/chat.repository";
import { MemoriaRepository } from "@/repositories/memoria.repository";
import { textoParaSaudacao } from "@/lib/lume/memoria";

/**
 * GET /api/chat/conversas
 * Lista o histórico de conversas do cuidador autenticado 
 */
export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const conversas = await ChatRepository.findAllConversasByCuidador(
      session.userId
    );

    return NextResponse.json({ conversas }, { status: 200 });
  } catch (error) {
    console.error("Erro ao listar conversas:", error);
    return NextResponse.json(
      { error: "Erro interno ao obter o histórico de conversas." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/chat/conversas
 * Inicia uma nova sessão de conversa com acolhimento proativo do Lume
 */
export async function POST(request: Request) {
  try {
    const cuidador = await getCuidador();
    if (!cuidador) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { pessoaCuidadaId } = body;

    // Sem id = conversa sem associação (nunca se escolhe a primeira da lista).
    // Com id, tem de pertencer ao cuidador autenticado.
    let dependenteAtivo = null;
    if (pessoaCuidadaId) {
      if (typeof pessoaCuidadaId !== "string") {
        return NextResponse.json(
          { error: "Pessoa cuidada inválida ou sem permissão." },
          { status: 404 }
        );
      }
      const lista = await ChatRepository.getDependentesContexto(
        cuidador.id,
        pessoaCuidadaId
      );
      if (lista.length === 0) {
        return NextResponse.json(
          { error: "Pessoa cuidada inválida ou sem permissão." },
          { status: 404 }
        );
      }
      dependenteAtivo = lista[0];
    }

    // Assunto em aberto da última vez (só com a memória ativa): usa-se uma vez e apaga-se.
    // Uma falha aqui nunca impede a conversa.
    let assunto: { id: string; texto: string } | null = null;
    try {
      assunto = await MemoriaRepository.encontrarAssuntoEmAberto(
        cuidador.id,
        dependenteAtivo?.id ?? null,
      );
    } catch (err) {
      console.error("Erro ao procurar assunto em aberto do Lume:", err);
    }
    const textoAssunto = assunto
      ? textoParaSaudacao(assunto.texto, dependenteAtivo?.nome)
      : null;
    const seguimento = textoAssunto
      ? ` Da última vez falaste de «${textoAssunto}». Como correu?`
      : " Como te sentes hoje?";

    const saudacao = dependenteAtivo
      ? `Olá${cuidador.username ? `, ${cuidador.username}` : ""}! Estou aqui para te ouvir, sem julgamentos. Sei que estás a cuidar de ${dependenteAtivo.nome}.${seguimento}`
      : `Olá${cuidador.username ? `, ${cuidador.username}` : ""}! Estou aqui para te ouvir, sem julgamentos.${seguimento}`;

    const novaConversa = await ChatRepository.createConversa(
      cuidador.id,
      dependenteAtivo?.id ?? null,
      saudacao
    );

    if (assunto) {
      await MemoriaRepository.apagar(assunto.id, cuidador.id).catch((err) =>
        console.error("Erro ao apagar o assunto em aberto usado:", err),
      );
    }

    return NextResponse.json(
      {
        message: "Conversa iniciada.",
        conversa: ChatRepository.paraCliente(novaConversa),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao criar conversa:", error);
    return NextResponse.json(
      { error: "Erro interno ao iniciar conversa." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/chat/conversas
 * Apaga todo o histórico de conversas do cuidador
 */
export async function DELETE() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    await ChatRepository.deleteAllConversasByCuidador(session.userId);

    return NextResponse.json(
      { message: "Histórico de conversas eliminado com sucesso." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erro ao limpar histórico de conversas:", error);
    return NextResponse.json(
      { error: "Erro interno ao limpar o histórico." },
      { status: 500 }
    );
  }
}