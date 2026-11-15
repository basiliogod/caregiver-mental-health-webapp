import { prisma } from "@/lib/prisma";
import { Prisma, RegistoHumor } from "@/generated/prisma/client";

export interface CreateRegistoHumorInput {
  cuidadorId: string;
  mood: number; // 1 a 5
  stress: number; // 1 a 5
  contextIds?: string[];
  note?: string;
  recordedAt?: Date;
}

export interface FindHistoricoFilters {
  cuidadorId: string;
  search?: string;
  filtro?: "todos" | "humor_baixo" | "stress_elevado" | "este_mes";
  contexto?: string;
  from?: Date;
  to?: Date;
  mood?: number;
  stress?: number;
  lowMood?: boolean;
  highStress?: boolean;
  ordem?: "asc" | "desc";
}

export class MoodRepository {
  /**
   * Cria um novo registo de humor e stress
   */
  static async create(data: CreateRegistoHumorInput): Promise<RegistoHumor> {
    return prisma.registoHumor.create({
      data: {
        cuidadorId: data.cuidadorId,
        mood: data.mood,
        stress: data.stress,
        contextIds: data.contextIds ?? [],
        note: data.note?.trim() ?? "",
        ...(data.recordedAt && { recordedAt: data.recordedAt }),
      },
    });
  }

  /**
   * Obtém o último registo efetuado pelo cuidador (Cartões Início e Bem-Estar)
   */
  static async findLatestByCuidador(
    cuidadorId: string
  ): Promise<RegistoHumor | null> {
    return prisma.registoHumor.findFirst({
      where: { cuidadorId },
      orderBy: { recordedAt: "desc" },
    });
  }

  /**
   * Procura um registo específico pelo ID
   */
  static async findById(id: string): Promise<RegistoHumor | null> {
    return prisma.registoHumor.findUnique({
      where: { id },
    });
  }

  /**
   * Lista o histórico com pesquisa textual, filtros e ordenação por data
   */
  static async findHistorico(
    filters: FindHistoricoFilters
  ): Promise<RegistoHumor[]> {
    const {
      cuidadorId,
      search,
      filtro = "todos",
      contexto,
      from,
      to,
      mood,
      stress,
      lowMood,
      highStress,
      ordem = "desc",
    } = filters;

    const where: Prisma.RegistoHumorWhereInput = {
      cuidadorId,
    };

    // Filtros de humor e stress (booleano, rápido ou valor exato)
    if (lowMood || filtro === "humor_baixo") {
      where.mood = { lte: 2 };
    } else if (mood !== undefined) {
      where.mood = mood;
    }

    if (highStress || filtro === "stress_elevado") {
      where.stress = { gte: 4 };
    } else if (stress !== undefined) {
      where.stress = stress;
    }

    // Intervalo temporal
    if (from || to) {
      where.recordedAt = {
        ...(from && { gte: from }),
        ...(to && { lte: to }),
      };
    } else if (filtro === "este_mes") {
      const inicioMes = new Date();
      inicioMes.setDate(1);
      inicioMes.setHours(0, 0, 0, 0);
      where.recordedAt = { gte: inicioMes };
    }

    // Filtro por tag de contexto específica
    if (contexto && contexto.trim() !== "") {
      where.contextIds = { has: contexto.trim() };
    }

    // Pesquisa textual na nota ou nas tags de contexto
    if (search && search.trim() !== "") {
      const termo = search.trim();
      where.OR = [
        { note: { contains: termo, mode: "insensitive" } },
        { contextIds: { has: termo } },
      ];
    }

    return prisma.registoHumor.findMany({
      where,
      orderBy: { recordedAt: ordem },
    });
  }

  /**
   * Obtém todos os registos dentro de um intervalo temporal para cálculo de evolução
   */
  static async findByDateRange(
    cuidadorId: string,
    dataInicio: Date,
    dataFim: Date
  ): Promise<RegistoHumor[]> {
    return prisma.registoHumor.findMany({
      where: {
        cuidadorId,
        recordedAt: {
          gte: dataInicio,
          lte: dataFim,
        },
      },
      orderBy: { recordedAt: "asc" },
    });
  }

  /**
   * Obtém os 3 períodos de análise favoritos do cuidador
   */
  static async getPreferenciasPeriodos(cuidadorId: string): Promise<string[]> {
    const user = await prisma.utilizador.findUnique({
      where: { id: cuidadorId },
      select: { preferenciasPeriodos: true },
    });
    return user?.preferenciasPeriodos ?? ["week", "month", "quarter"];
  }

  /**
   * Atualiza os 3 períodos de análise favoritos do cuidador
   */
  static async updatePreferenciasPeriodos(
    cuidadorId: string,
    periodos: string[]
  ): Promise<string[]> {
    const updated = await prisma.utilizador.update({
      where: { id: cuidadorId },
      data: { preferenciasPeriodos: periodos },
      select: { preferenciasPeriodos: true },
    });
    return updated.preferenciasPeriodos;
  }

  /**
   * Elimina um registo pontual de humor
   */
  static async deleteById(id: string): Promise<RegistoHumor> {
    return prisma.registoHumor.delete({
      where: { id },
    });
  }

  /**
   * Elimina todo o histórico de registos de humor do cuidador
   */
  static async deleteAllByCuidador(cuidadorId: string) {
    return prisma.registoHumor.deleteMany({
      where: { cuidadorId },
    });
  }
}