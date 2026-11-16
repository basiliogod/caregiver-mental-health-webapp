import { prisma } from "@/lib/prisma";
import type { LembreteInput } from "@/lib/lembretes";

export class ReminderRepository {
  static findByCuidador(cuidadorId: string) {
    return prisma.configuracaoLembrete.findMany({
      where: { cuidadorId },
      orderBy: { id: "asc" },
    });
  }

  static findById(id: string, cuidadorId: string) {
    return prisma.configuracaoLembrete.findFirst({ where: { id, cuidadorId } });
  }

  static create(cuidadorId: string, input: LembreteInput) {
    return prisma.configuracaoLembrete.create({
      data: { ...input, descricao: input.descricao.trim(), cuidadorId },
    });
  }

  static async update(id: string, cuidadorId: string, input: LembreteInput) {
    const rows = await prisma.configuracaoLembrete.updateManyAndReturn({
      where: { id, cuidadorId },
      data: { ...input, descricao: input.descricao.trim() },
    });
    return rows[0] ?? null;
  }

  static delete(id: string, cuidadorId: string) {
    return prisma.configuracaoLembrete.deleteMany({
      where: { id, cuidadorId },
    });
  }
}
