import { prisma } from "@/lib/prisma";
import { PessoaCuidada, Sexo } from "@/generated/prisma/client";

export interface CreatePessoaCuidadaInput {
  nome: string;
  idade: number;
  sexo: Sexo;
  doencas?: string[];
  zonasCorpoAfetadas?: string[];
  observacoesFisicas?: string | null;
  cuidadorId: string;
}

export interface UpdatePessoaCuidadaInput {
  nome?: string;
  idade?: number;
  sexo?: Sexo;
  doencas?: string[];
  zonasCorpoAfetadas?: string[];
  observacoesFisicas?: string | null;
}

export class PessoaCuidadaRepository {
  /**
   * Lista todas as pessoas cuidadas associadas a um cuidador
   */
  static async findAllByCuidador(cuidadorId: string): Promise<PessoaCuidada[]> {
    return prisma.pessoaCuidada.findMany({
      where: { cuidadorId },
      orderBy: { nome: "asc" },
    });
  }

  /**
   * Procura uma pessoa cuidada específica pelo seu ID
   */
  static async findById(id: string): Promise<PessoaCuidada | null> {
    return prisma.pessoaCuidada.findUnique({
      where: { id },
    });
  }

  /**
   * Regista uma nova pessoa cuidada na base de dados
   */
  static async create(data: CreatePessoaCuidadaInput): Promise<PessoaCuidada> {
    return prisma.pessoaCuidada.create({
      data: {
        nome: data.nome.trim(),
        idade: data.idade,
        sexo: data.sexo,
        doencas: data.doencas ?? [],
        zonasCorpoAfetadas: data.zonasCorpoAfetadas ?? [],
        observacoesFisicas: data.observacoesFisicas?.trim() || null,
        cuidadorId: data.cuidadorId,
      },
    });
  }

  /**
   * Atualiza os dados demográficos, queixas corporais ou doenças crónicas
   */
  static async update(
    id: string,
    data: UpdatePessoaCuidadaInput
  ): Promise<PessoaCuidada> {
    return prisma.pessoaCuidada.update({
      where: { id },
      data: {
        ...(data.nome !== undefined && { nome: data.nome.trim() }),
        ...(data.idade !== undefined && { idade: data.idade }),
        ...(data.sexo !== undefined && { sexo: data.sexo }),
        ...(data.doencas !== undefined && { doencas: data.doencas }),
        ...(data.zonasCorpoAfetadas !== undefined && {
          zonasCorpoAfetadas: data.zonasCorpoAfetadas,
        }),
        ...(data.observacoesFisicas !== undefined && {
          observacoesFisicas: data.observacoesFisicas?.trim() || null,
        }),
      },
    });
  }

  /**
   * Remove o registo de uma pessoa cuidada
   */
  static async deleteById(id: string): Promise<PessoaCuidada> {
    return prisma.pessoaCuidada.delete({
      where: { id },
    });
  }
}