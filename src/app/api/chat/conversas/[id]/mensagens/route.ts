import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { getCuidador } from "@/lib/api-caregiver";
import { ChatRepository } from "@/repositories/chat.repository";
import { TipoRemetente } from "@/generated/prisma/client";
import { gerarRespostaLumeComFallback } from "@/lib/lume-ai";
import { avaliarRegras } from "@/lib/lume/risco";
import { AdminRepository } from "@/repositories/admin.repository";
import { MemoriaRepository } from "@/repositories/memoria.repository";
import { criarLimitador } from "@/lib/lume/limite";
import { prepararContexto } from "@/lib/lume/resumo";

interface RouteContext {
  params: Promise<{ id: string }>;
}

// Dá folga ao prazo de 18 s do trabalho externo (ver lume-ai.ts).
export const maxDuration = 30;

const MAX_MENSAGEM = 4000;
const limitador = criarLimitador({ porMinuto: 6, porDia: 100 });

/**
 * POST /api/chat/conversas/[id]/mensagens
 * Envia uma mensagem do utilizador, guarda no histórico e devolve a resposta do Lume (via Gemini ou Groq com fallback)
 */
export async function POST(request: Request, context: RouteContext) {
  try {
    const cuidador = await getCuidador();
    if (!cuidador) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const { conteudo } = body;

    if (!conteudo || typeof conteudo !== "string" || conteudo.trim() === "") {
      return NextResponse.json(
        { error: "A mensagem não pode estar vazia." },
        { status: 400 },
      );
    }

    // O maxLength da interface não protege o servidor: custo e quota dependem deste limite.
    if (conteudo.length > MAX_MENSAGEM) {
      return NextResponse.json(
        { error: `A mensagem não pode ter mais de ${MAX_MENSAGEM} caracteres.` },
        { status: 400 },
      );
    }

    // Verificar posse e estado da conversa
    const encontrada = await ChatRepository.findConversaWithMensagens(
      id,
      cuidador.id,
    );

    if (!encontrada) {
      return NextResponse.json(
        { error: "Conversa não encontrada." },
        { status: 404 },
      );
    }

    const conversa = await ChatRepository.encerrarSeInativa(encontrada);

    // 409: o cliente distingue "conversa terminada" de um pedido inválido.
    if (!conversa.ativa) {
      return NextResponse.json(
        { error: "Esta conversa já foi encerrada. Inicie uma nova sessão." },
        { status: 409 },
      );
    }

    // Limite por conta (a demonstração tem quotas gratuitas limitadas).
    const limite = limitador.verificar(cuidador.id);
    if (!limite.permitido) {
      return NextResponse.json(
        {
          error:
            limite.motivo === "minuto"
              ? "Estás a enviar mensagens muito depressa. Espera um minuto e tenta outra vez."
              : "Atingiste o limite diário de mensagens da demonstração. Volta amanhã.",
        },
        { status: 429 },
      );
    }

    // Memória (só com adesão). Uma falha ao ler nunca impede a conversa.
    let memoria: { ativa: boolean; itens: Array<{ categoria: string; texto: string }> } =
      { ativa: false, itens: [] };
    try {
      const prefs = await MemoriaRepository.obterPreferencias(cuidador.id);
      if (prefs.ativa) {
        const itens = await MemoriaRepository.listarParaContexto(
          cuidador.id,
          conversa.pessoaCuidadaId,
        );
        memoria = {
          ativa: true,
          itens: itens.map((m) => ({ categoria: m.categoria, texto: m.texto })),
        };
      }
    } catch (err) {
      console.error("Erro ao carregar a memória do Lume:", err);
    }

    // Gerar primeiro: a decisão de risco (regras + modelo) marca ambas as mensagens,
    // e uma falha na geração não deixa a mensagem do utilizador sem resposta.
    // Janela das últimas mensagens mais o resumo do que ficou para trás (conversas longas).
    const contexto = prepararContexto(conversa.mensagens, conversa.resumoAte);

    const inicio = Date.now();
    const resultado = await gerarRespostaLumeComFallback({
      signal: request.signal,
      memoria,
      mensagem: conteudo,
      historico: contexto.historico,
      historicoCompleto: conversa.mensagens,
      resumo: conversa.resumo,
      paraResumir: contexto.paraResumir,
      dependente: conversa.pessoaCuidada,
      nomesConhecidos: [
        { nome: conversa.pessoaCuidada?.nome, etiqueta: "[pessoa cuidada]" },
        { nome: cuidador.username, etiqueta: "[cuidador]" },
      ].flatMap(({ nome, etiqueta }) => (nome ? [{ nome, etiqueta }] : [])),
      regra: avaliarRegras(conteudo),
      criseAnterior: conversa.contemAlertaCrise,
      exercicios: conversa.exercicios,
    });

    // Registo operacional sem conteúdo nem identificadores.
    console.info(
      `[Lume] mecanismo=${resultado.mecanismo} fornecedor=${resultado.fornecedor ?? "-"} risco=${resultado.risco} encaminhamento=${resultado.acionaEncaminhamento} duracaoMs=${Date.now() - inicio}`,
    );

    const mensagemUtilizador = await ChatRepository.addMensagem(
      {
        conversaId: id,
        conteudo,
        remetente: TipoRemetente.UTILIZADOR,
        acionaEncaminhamento: resultado.acionaEncaminhamento,
      },
      resultado.marcarConversa,
    );

    const mensagemAssistente = await ChatRepository.addMensagem({
      conversaId: id,
      conteudo: resultado.texto,
      remetente: TipoRemetente.ASSISTENTE,
      acionaEncaminhamento: resultado.acionaEncaminhamento,
    });

    // Resumo atualizado (se foi pedido e veio válido); se falhar, tenta-se na mensagem seguinte.
    if (resultado.resumoNovo && contexto.novoResumoAte !== null) {
      await ChatRepository.guardarResumo(
        id,
        resultado.resumoNovo,
        contexto.novoResumoAte,
      ).catch((err) => console.error("Erro ao guardar o resumo da conversa:", err));
    }

    // Factos explícitos já validados; uma falha de memória não bloqueia a resposta.
    if (resultado.memoriasPropostas.length > 0) {
      await MemoriaRepository.criarExtraidas(
        cuidador.id,
        resultado.memoriasPropostas,
        {
          pessoaCuidadaId: conversa.pessoaCuidadaId,
          conversaOrigemId: id,
          mensagemOrigemId: mensagemUtilizador.id,
        },
      ).catch((err) => console.error("Erro ao guardar memória do Lume:", err));
    }

    // Alerta à equipa sem conteúdo do chat; uma falha não bloqueia a resposta ao cuidador.
    if (resultado.criarAlerta) {
      await AdminRepository.criarAlertaCriseLume(cuidador.id).catch((err) =>
        console.error("Erro ao criar alerta de crise do Lume:", err),
      );
    }

    return NextResponse.json(
      {
        mensagemUtilizador,
        mensagemAssistente,
        acionaEncaminhamento: resultado.acionaEncaminhamento,
        mecanismo: resultado.mecanismo,
      },
      { status: 201 },
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("Erro ao processar mensagem do chat:", error);
    return NextResponse.json(
      {
        error:
          "Não foi possível enviar a mensagem. Verifique a ligação e tente novamente.",
      },
      { status: 500 },
    );
  }
}
