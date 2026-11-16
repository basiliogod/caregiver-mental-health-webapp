import type { ProblemaFisicoInput } from "@/lib/problemas-fisicos";
import { prisma } from "@/lib/prisma";
import { Sexo } from "@/generated/prisma/client";

export interface CreatePessoaCuidadaInput {
  nome: string;
  idade: number;
  sexo: Sexo;
  doencas?: string[];
  problemasFisicos?: ProblemaFisicoInput[];
  observacoesFisicas?: string | null;
  cuidadorId: string;
}

export interface UpdatePessoaCuidadaInput {
  nome?: string;
  idade?: number;
  sexo?: Sexo;
  doencas?: string[];
  problemasFisicos?: ProblemaFisicoInput[];
  observacoesFisicas?: string | null;
}

export class PessoaCuidadaRepository {
  /**
   * Lista todas as pessoas cuidadas associadas a um cuidador
   */
  static async findAllByCuidador(cuidadorId: string) {
    return prisma.pessoaCuidada.findMany({
      where: { cuidadorId },
      include: { problemasFisicos: true },
      orderBy: { nome: "asc" },
    });
  }

  /**
   * Procura uma pessoa cuidada específica pelo seu ID
   */
  static async findById(id: string) {
    return prisma.pessoaCuidada.findUnique({
      where: { id },
      include: { problemasFisicos: true },
    });
  }

  /**
   * Regista uma nova pessoa cuidada na base de dados
   */
  static async create(data: CreatePessoaCuidadaInput) {
    return prisma.pessoaCuidada.create({
      include: { problemasFisicos: true },
      data: {
        nome: data.nome.trim(),
        idade: data.idade,
        sexo: data.sexo,
        doencas: data.doencas ?? [],
        problemasFisicos: {
          create: (data.problemasFisicos ?? []).map((p) => ({
            zona: p.zona.trim(),
            observacao: p.observacao?.trim() || null,
          })),
        },
        observacoesFisicas: data.observacoesFisicas?.trim() || null,
        cuidadorId: data.cuidadorId,
      },
    });
  }

  /**
   * Atualiza os dados demográficos, queixas corporais ou doenças crónicas
   */
  static async update(id: string, data: UpdatePessoaCuidadaInput) {
    return prisma.pessoaCuidada.update({
      where: { id },
      include: { problemasFisicos: true },
      data: {
        ...(data.nome !== undefined && { nome: data.nome.trim() }),
        ...(data.idade !== undefined && { idade: data.idade }),
        ...(data.sexo !== undefined && { sexo: data.sexo }),
        ...(data.doencas !== undefined && { doencas: data.doencas }),
        ...(data.problemasFisicos !== undefined && {
          problemasFisicos: {
            deleteMany: {},
            create: data.problemasFisicos.map((p) => ({
              zona: p.zona.trim(),
              observacao: p.observacao?.trim() || null,
            })),
          },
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
  static async deleteById(id: string) {
    return prisma.pessoaCuidada.delete({
      where: { id },
      include: { problemasFisicos: true },
    });
  }
}
