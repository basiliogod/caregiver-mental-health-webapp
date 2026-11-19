import { LIMITS } from "@/lib/bem-estar/catalog";
import { prisma } from "@/lib/prisma";
import { ContextoHumor, NivelHumor, Prisma } from "@/generated/prisma/client";
import { CONTEXTOS_HUMOR, NIVEIS_HUMOR } from "@/lib/humor";
import { inicioDiaLisboa, diaLisboa } from "@/lib/datas";

export interface CreateRegistoHumorInput {
  cuidadorId: string;
  nivel: NivelHumor;
  nivelStress: number;
  tagsContexto?: ContextoHumor[];
  notasOpcionais?: string | null;
  outroContextoPositivo?: string | null;
  outroContextoNegativo?: string | null;
  dataHora?: Date;
}

export interface FindHistoricoFilters {
  cuidadorId: string;
  search?: string;
  filtro?: "todos" | "humor_baixo" | "stress_elevado" | "este_mes";
  contexto?: string;
  from?: Date;
  to?: Date;
  nivel?: number;
  nivelStress?: number;
  lowMood?: boolean;
  highStress?: boolean;
  ordem?: "asc" | "desc";
}

export class MoodRepository {
  static create(data: CreateRegistoHumorInput) {
    return prisma.registoHumor.create({
      data: {
        ...data,
        tagsContexto: data.tagsContexto ?? [],
        notasOpcionais: data.notasOpcionais?.trim() || null,
      },
    });
  }

  static findLatestByCuidador(cuidadorId: string) {
    return prisma.registoHumor.findFirst({
      where: { cuidadorId },
      orderBy: { dataHora: "desc" },
    });
  }

  static findById(id: string) {
    return prisma.registoHumor.findUnique({ where: { id } });
  }

  static findHistorico(filters: FindHistoricoFilters) {
    const where: Prisma.RegistoHumorWhereInput = {
      cuidadorId: filters.cuidadorId,
    };
    if (filters.lowMood || filters.filtro === "humor_baixo") {
      where.nivel = { in: NIVEIS_HUMOR.slice(0, LIMITS.lowMood) };
    } else if (filters.nivel !== undefined) {
      where.nivel = NIVEIS_HUMOR[filters.nivel - 1];
    }
    if (filters.highStress || filters.filtro === "stress_elevado") {
      where.nivelStress = { gte: LIMITS.highStress };
    } else if (filters.nivelStress !== undefined) {
      where.nivelStress = filters.nivelStress;
    }
    if (filters.from || filters.to) {
      where.dataHora = { gte: filters.from, lte: filters.to };
    } else if (filters.filtro === "este_mes") {
      const inicio = inicioDiaLisboa(`${diaLisboa(new Date()).slice(0, 7)}-01`);
      where.dataHora = { gte: inicio };
    }
    if (filters.contexto)
      where.tagsContexto = { has: filters.contexto as ContextoHumor };
    if (filters.search?.trim()) {
      const termo = filters.search.trim();
      const contextos = CONTEXTOS_HUMOR.filter((c) =>
        c.label
          .toLocaleLowerCase("pt-PT")
          .includes(termo.toLocaleLowerCase("pt-PT")),
      ).map((c) => c.id);
      where.OR = [
        { notasOpcionais: { contains: termo, mode: "insensitive" } },
        { outroContextoPositivo: { contains: termo, mode: "insensitive" } },
        { outroContextoNegativo: { contains: termo, mode: "insensitive" } },
        { tagsContexto: { hasSome: contextos } },
      ];
    }
    return prisma.registoHumor.findMany({
      where,
      orderBy: [{ dataHora: filters.ordem ?? "desc" }, { id: "asc" }],
    });
  }

  static findByDateRange(cuidadorId: string, dataInicio: Date, dataFim: Date) {
    return prisma.registoHumor.findMany({
      where: { cuidadorId, dataHora: { gte: dataInicio, lte: dataFim } },
      orderBy: [{ dataHora: "asc" }, { id: "asc" }],
    });
  }

  static deleteById(id: string) {
    return prisma.registoHumor.delete({ where: { id } });
  }

  static deleteAllByCuidador(cuidadorId: string) {
    return prisma.registoHumor.deleteMany({ where: { cuidadorId } });
  }
}
