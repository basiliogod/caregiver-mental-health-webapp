import { prisma } from "@/lib/prisma";
import { conversaExpirada } from "@/lib/lume/sessao";
import {
  Conversa,
  ExercicioAlivio,
  ImpactoAlivio,
  Mensagem,
  TipoRemetente,
} from "@/generated/prisma/client";

export interface RegistarFeedbackMicropausaInput {
  titulo?: string;
  duracaoMinutos?: number;
  instrucoes?: string;
  avaliacaoFinal: ImpactoAlivio;
  conversaId?: string | null;
  cuidadorId: string;
}

export interface CreateMensagemInput {
  conversaId: string;
  conteudo: string;
  remetente: TipoRemetente;
  acionaEncaminhamento?: boolean;
  recursoEncaminhadoId?: string | null;
}

export class ChatRepository {
  /**
   * Guarda o resumo das mensagens que já saíram da janela enviada ao modelo e quantas cobre.
   * O resumo é dado derivado da conversa: apaga-se com ela.
   */
  static async guardarResumo(
    conversaId: string,
    resumo: string,
    resumoAte: number,
  ) {
    await prisma.conversa.update({
      where: { id: conversaId },
      data: { resumo, resumoAte },
    });
  }

  /**
   * Vista mínima de uma conversa para o browser: sem doenças, observações nem problemas físicos.
   */
  static paraCliente(conversa: {
    id: string;
    ativa: boolean;
    contemAlertaCrise: boolean;
    mensagens: Mensagem[];
    pessoaCuidada?: { id: string; nome: string } | null;
  }) {
    return {
      id: conversa.id,
      ativa: conversa.ativa,
      contemAlertaCrise: conversa.contemAlertaCrise,
      pessoaCuidada: conversa.pessoaCuidada
        ? { id: conversa.pessoaCuidada.id, nome: conversa.pessoaCuidada.nome }
        : null,
      mensagens: conversa.mensagens,
    };
  }

  /**
   * Obtém os perfis clínicos das pessoas cuidadas de um cuidador
   */
  static async getDependentesContexto(
    cuidadorId: string,
    dependenteId?: string | null,
  ) {
    if (dependenteId) {
      const especifico = await prisma.pessoaCuidada.findFirst({
        where: { id: dependenteId, cuidadorId },
        include: { problemasFisicos: true },
      });
      return especifico ? [especifico] : [];
    }

    return prisma.pessoaCuidada.findMany({
      where: { cuidadorId },
      include: { problemasFisicos: true },
      orderBy: { nome: "asc" },
    });
  }

  /**
   * Lista todas as conversas de um cuidador (para o Histórico de Dados)
   */
  static async findAllConversasByCuidador(cuidadorId: string) {
    return prisma.conversa.findMany({
      where: { cuidadorId },
      include: {
        mensagens: {
          orderBy: { dataHoraMensagem: "asc" },
          take: 1,
        },
        pessoaCuidada: {
          select: { id: true, nome: true },
        },
      },
      orderBy: { dataInicio: "desc" },
    });
  }

  /**
   * Histórico de dados do perfil: conversas com a primeira mensagem escrita
   * pelo cuidador, que serve de título.
   */
  static async findHistoricoByCuidador(cuidadorId: string) {
    return prisma.conversa.findMany({
      where: { cuidadorId },
      select: {
        id: true,
        dataInicio: true,
        mensagens: {
          where: { remetente: "UTILIZADOR" },
          orderBy: { dataHoraMensagem: "asc" },
          take: 1,
          select: { conteudo: true },
        },
      },
      orderBy: { dataInicio: "desc" },
    });
  }

  /**
   * Obtém uma conversa completa com todas as suas mensagens por ordem cronológica
   */
  static async findConversaWithMensagens(
    conversaId: string,
    cuidadorId: string,
  ) {
    return prisma.conversa.findFirst({
      where: { id: conversaId, cuidadorId },
      include: {
        mensagens: {
          orderBy: { dataHoraMensagem: "asc" },
        },
        pessoaCuidada: {
          include: { problemasFisicos: true },
        },
        exercicios: true,
      },
    });
  }

  /**
   * Fecha a conversa se a última mensagem (ou o início) passou o limite de inatividade.
   * `mensagens` tem de vir por ordem cronológica, como em `findConversaWithMensagens`.
   */
  static async encerrarSeInativa<
    T extends {
      id: string;
      ativa: boolean;
      dataInicio: Date;
      mensagens: { dataHoraMensagem: Date }[];
    },
  >(conversa: T): Promise<T> {
    if (!conversa.ativa) return conversa;
    const ultima =
      conversa.mensagens[conversa.mensagens.length - 1]?.dataHoraMensagem ??
      conversa.dataInicio;
    if (!conversaExpirada(ultima)) return conversa;
    await ChatRepository.encerrarConversa(conversa.id);
    return { ...conversa, ativa: false };
  }

  /**
   * Id da conversa ativa mais recente do cuidador, ou null se não houver ou já tiver expirado.
   */
  static async findConversaAtivaRecente(
    cuidadorId: string,
  ): Promise<{ id: string } | null> {
    const conversa = await prisma.conversa.findFirst({
      where: { cuidadorId, ativa: true },
      orderBy: { dataInicio: "desc" },
      include: {
        mensagens: { orderBy: { dataHoraMensagem: "desc" }, take: 1 },
      },
    });
    if (!conversa) return null;
    const atual = await ChatRepository.encerrarSeInativa(conversa);
    return atual.ativa ? { id: atual.id } : null;
  }

  /**
   * Verifica se uma conversa pertence ao cuidador autenticado
   */
  static async findConversaByIdAndCuidador(
    conversaId: string,
    cuidadorId: string,
  ): Promise<Conversa | null> {
    return prisma.conversa.findFirst({
      where: { id: conversaId, cuidadorId },
    });
  }

  /**
   * Cria uma nova sessão de conversa com mensagem inicial de acolhimento do Lume
   */
  static async createConversa(
    cuidadorId: string,
    pessoaCuidadaId?: string | null,
    mensagemInicialAssistente?: string,
  ) {
    // No máximo uma conversa ativa por cuidador: fecha as que ficaram esquecidas.
    await prisma.conversa.updateMany({
      where: { cuidadorId, ativa: true },
      data: { ativa: false },
    });
    return prisma.conversa.create({
      data: {
        cuidadorId,
        pessoaCuidadaId: pessoaCuidadaId || null,
        ativa: true,
        ...(mensagemInicialAssistente && {
          mensagens: {
            create: {
              conteudo: mensagemInicialAssistente,
              remetente: TipoRemetente.ASSISTENTE,
            },
          },
        }),
      },
      include: {
        mensagens: {
          orderBy: { dataHoraMensagem: "asc" },
        },
        pessoaCuidada: {
          include: { problemasFisicos: true },
        },
      },
    });
  }

  /**
   * Adiciona uma mensagem atómica a uma conversa e atualiza alerta de crise se necessário
   */
  static async addMensagem(
    data: CreateMensagemInput,
    marcarCriseNaConversa = false,
  ): Promise<Mensagem> {
    const [mensagem] = await prisma.$transaction([
      prisma.mensagem.create({
        data: {
          conversaId: data.conversaId,
          conteudo: data.conteudo.trim(),
          remetente: data.remetente,
          acionaEncaminhamento: data.acionaEncaminhamento ?? false,
          recursoEncaminhadoId: data.recursoEncaminhadoId || null,
        },
      }),
      ...(marcarCriseNaConversa
        ? [
            prisma.conversa.update({
              where: { id: data.conversaId },
              data: { contemAlertaCrise: true },
            }),
          ]
        : []),
    ]);

    return mensagem;
  }

  /**
   * Encerra uma sessão de conversa ativa
   */
  static async encerrarConversa(conversaId: string): Promise<Conversa> {
    return prisma.conversa.update({
      where: { id: conversaId },
      data: { ativa: false },
    });
  }

  /**
   * Elimina uma conversa específica
   */
  static async deleteConversaById(conversaId: string): Promise<Conversa> {
    return prisma.conversa.delete({
      where: { id: conversaId },
    });
  }

  /**
   * Elimina todo o histórico de conversas de um cuidador
   */
  static async deleteAllConversasByCuidador(cuidadorId: string) {
    return prisma.conversa.deleteMany({
      where: { cuidadorId },
    });
  }

  /**
   * Regista a avaliação subjetiva (MELHOR, IGUAL, PIOR) no fecho de uma micropausa
   */
  static async registarFeedbackMicropausa(
    data: RegistarFeedbackMicropausaInput,
  ): Promise<ExercicioAlivio> {
    return prisma.$transaction(async (tx) => {
      const cuidador = await tx.utilizador.findFirst({
        where: { id: data.cuidadorId, role: "CUIDADOR" },
      });
      if (!cuidador) throw new Error("A micropausa exige um cuidador.");
      let conversaId = data.conversaId;
      if (conversaId) {
        const conversa = await tx.conversa.findFirst({
          where: { id: conversaId, cuidadorId: data.cuidadorId },
        });
        if (!conversa) throw new Error("Conversa sem permissão de acesso.");
      } else {
        const conversa = await tx.conversa.create({
          data: {
            cuidadorId: data.cuidadorId,
            mensagens: {
              create: {
                remetente: "ASSISTENTE",
                conteudo:
                  "Podemos reservar um momento para uma pausa, ao teu ritmo.",
              },
            },
          },
        });
        conversaId = conversa.id;
      }
      return tx.exercicioAlivio.create({
        data: {
          titulo: data.titulo?.trim() || "Pausa de respiração guiada (2 min)",
          duracaoMinutos: data.duracaoMinutos ?? 2,
          instrucoes:
            data.instrucoes?.trim() ||
            "Inspirar suavemente durante 4 segundos e expirar devagar durante 6 segundos.",
          avaliacaoFinal: data.avaliacaoFinal,
          conversaId,
        },
      });
    });
  }
}
