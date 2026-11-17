import { prisma } from "@/lib/prisma";
import {
  CategoriaRecurso,
  Prisma,
  RecursoApoio,
} from "@/generated/prisma/client";

export interface FindRecursosFilters {
  search?: string;
  categoria?: CategoriaRecurso;
  gratuito?: boolean;
}

export interface CreateRecursoInput {
  nome: string;
  categoria: CategoriaRecurso;
  contactoTelefonico: string;
  localizacao?: string | null;
  horario?: string | null;
  descricao: string;
  gratuito?: boolean;
  adminId?: string | null;
}

export interface UpdateRecursoInput {
  nome?: string;
  categoria?: CategoriaRecurso;
  contactoTelefonico?: string;
  localizacao?: string | null;
  horario?: string | null;
  descricao?: string;
  gratuito?: boolean;
}

export class ResourceRepository {
  /**
   * Lista o diretório de recursos com pesquisa textual e filtro por categoria
   */
  static async findAll(filters: FindRecursosFilters): Promise<RecursoApoio[]> {
    const { search, categoria, gratuito } = filters;

    const where: Prisma.RecursoApoioWhereInput = {};

    if (categoria) {
      where.categoria = categoria;
    }

    if (typeof gratuito === "boolean") {
      where.gratuito = gratuito;
    }

    if (search && search.trim() !== "") {
      const termo = search.trim();
      where.OR = [
        { nome: { contains: termo, mode: "insensitive" } },
        { descricao: { contains: termo, mode: "insensitive" } },
        { localizacao: { contains: termo, mode: "insensitive" } },
        { contactoTelefonico: { contains: termo, mode: "insensitive" } },
      ];
    }

    return prisma.recursoApoio.findMany({
      where,
      orderBy: [{ categoria: "asc" }, { nome: "asc" }],
    });
  }

  /**
   * Procura um recurso específico pelo ID
   */
  static async findById(id: string): Promise<RecursoApoio | null> {
    return prisma.recursoApoio.findUnique({
      where: { id },
    });
  }

  /**
   * Cria um novo recurso comunitário ou linha de apoio
   */
  static async create(data: CreateRecursoInput): Promise<RecursoApoio> {
    return prisma.recursoApoio.create({
      data: {
        nome: data.nome.trim(),
        categoria: data.categoria,
        contactoTelefonico: data.contactoTelefonico.trim(),
        localizacao: data.localizacao?.trim() || null,
        horario: data.horario?.trim() || null,
        descricao: data.descricao.trim(),
        gratuito: data.gratuito ?? true,
        adminId: data.adminId || null,
      },
    });
  }

  /**
   * Atualiza os dados de um recurso existente
   */
  static async update(
    id: string,
    data: UpdateRecursoInput,
  ): Promise<RecursoApoio> {
    return prisma.recursoApoio.update({
      where: { id },
      data: {
        ...(data.nome !== undefined && { nome: data.nome.trim() }),
        ...(data.categoria !== undefined && { categoria: data.categoria }),
        ...(data.contactoTelefonico !== undefined && {
          contactoTelefonico: data.contactoTelefonico.trim(),
        }),
        ...(data.localizacao !== undefined && {
          localizacao: data.localizacao?.trim() || null,
        }),
        ...(data.horario !== undefined && {
          horario: data.horario?.trim() || null,
        }),
        ...(data.descricao !== undefined && {
          descricao: data.descricao.trim(),
        }),
        ...(data.gratuito !== undefined && { gratuito: data.gratuito }),
      },
    });
  }

  /**
   * Remove um recurso do diretório
   */
  static async deleteById(id: string): Promise<RecursoApoio> {
    return prisma.recursoApoio.delete({
      where: { id },
    });
  }
}
