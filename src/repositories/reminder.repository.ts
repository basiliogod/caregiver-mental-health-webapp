import { prisma } from "@/lib/prisma";
import { ConfiguracaoLembrete } from "@/generated/prisma/client";

export interface UpsertLembreteInput {
  cuidadorId: string;
  ativo: boolean;
  frequenciaDias: number[]; 
  horario: string; 
}

export class ReminderRepository {
  /**
   * Obtém a configuração de lembretes do cuidador autenticado 
   */
  static async findByCuidador(
    cuidadorId: string
  ): Promise<ConfiguracaoLembrete | null> {
    return prisma.configuracaoLembrete.findUnique({
      where: { cuidadorId },
    });
  }

  /**
   * Cria ou atualiza a configuração de lembretes do cuidador
   */
  static async upsert(
    data: UpsertLembreteInput
  ): Promise<ConfiguracaoLembrete> {
    return prisma.configuracaoLembrete.upsert({
      where: { cuidadorId: data.cuidadorId },
      create: {
        cuidadorId: data.cuidadorId,
        ativo: data.ativo,
        frequenciaDias: data.frequenciaDias,
        horario: data.horario,
      },
      update: {
        ativo: data.ativo,
        frequenciaDias: data.frequenciaDias,
        horario: data.horario,
      },
    });
  }

  /**
   * Elimina a configuração de lembretes do cuidador
   */
  static async deleteByCuidador(
    cuidadorId: string
  ): Promise<ConfiguracaoLembrete | null> {
    try {
      return await prisma.configuracaoLembrete.delete({
        where: { cuidadorId },
      });
    } catch {
      return null;
    }
  }
}