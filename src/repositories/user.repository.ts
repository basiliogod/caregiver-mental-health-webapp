import { prisma } from "@/lib/prisma";
import { Role, Utilizador } from "@/generated/prisma/client";

export interface CreateCuidadorInput {
  email: string;
  passwordHash: string;
  username: string;
  consentimentoAnonimizacao: boolean;
}

export class UserRepository {

  /**
   * Procura um utilizador pelo endereço de e-mail
   */
  static async findByEmail(email: string): Promise<Utilizador | null> {
    return prisma.utilizador.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
  }

  /**
   * Procura um utilizador pelo nome de utilizador
   */
  static async findByUsername(username: string): Promise<Utilizador | null> {
    return prisma.utilizador.findFirst({
      where: {
        username: {
          equals: username.trim(),
          mode: "insensitive",
        },
      },
    });
  }

  /**
   * Procura um utilizador pelo seu ID único
   */
  static async findById(id: string): Promise<Utilizador | null> {
    return prisma.utilizador.findUnique({
      where: { id },
    });
  }

  /**
   * Cria uma nova conta de Cuidador na base de dados
   */
  static async createCuidador(data: CreateCuidadorInput): Promise<Utilizador> {
    return prisma.utilizador.create({
      data: {
        email: data.email.toLowerCase().trim(),
        passwordHash: data.passwordHash,
        username: data.username.trim(),
        consentimentoAnonimizacao: data.consentimentoAnonimizacao,
        role: Role.CUIDADOR,
      },
    });
  }

  /**
   * Atualiza a preferência de modo escuro do utilizador
   */
  static async updateTemaEscuro(
    id: string,
    temaEscuro: boolean
  ): Promise<Utilizador> {
    return prisma.utilizador.update({
      where: { id },
      data: { temaEscuro },
    });
  }

  /**
   * Elimina definitivamente o utilizador e todos os seus dados associados
   */
  static async deleteById(id: string): Promise<Utilizador> {
    return prisma.utilizador.delete({
      where: { id },
    });
  }
}