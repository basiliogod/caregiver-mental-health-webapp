import { prisma } from "@/lib/prisma";
import {
  Conversa,
  ExercicioAlivio,
  ImpactoAlivio,
  Mensagem,
  PessoaCuidada,
  TipoRemetente,
} from "@/generated/prisma/client";

export interface RegistarFeedbackMicropausaInput {
  titulo?: string;
  duracaoMinutos?: number;
  instrucoes?: string;
  avaliacaoFinal: ImpactoAlivio;
  conversaId?: string | null;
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
   * Obtém os perfis clínicos das pessoas cuidadas de um cuidador
   */
  static async getDependentesContexto(
    cuidadorId: string,
    dependenteId?: string | null,
  ): Promise<PessoaCuidada[]> {
    if (dependenteId) {
      const especifico = await prisma.pessoaCuidada.findFirst({
        where: { id: dependenteId, cuidadorId },
      });
      return especifico ? [especifico] : [];
    }

    return prisma.pessoaCuidada.findMany({
      where: { cuidadorId },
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
        pessoaCuidada: true,
      },
    });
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
        pessoaCuidada: true,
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
    return prisma.exercicioAlivio.create({
      data: {
        titulo: data.titulo?.trim() || "Pausa de respiração guiada (2 min)",
        duracaoMinutos: data.duracaoMinutos ?? 2,
        instrucoes:
          data.instrucoes?.trim() ||
          "Inspirar suavemente durante 4 segundos e expirar devagar durante 6 segundos.",
        avaliacaoFinal: data.avaliacaoFinal,
        conversaId: data.conversaId || null,
      },
    });
  }
}
