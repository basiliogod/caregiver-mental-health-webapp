import { pontuacaoHumor } from "@/lib/humor";
import { prisma } from "@/lib/prisma";
import { EstadoAcompanhamento, Role } from "@/generated/prisma/client";

export interface UpdateAlertaRiscoInput {
  estado?: EstadoAcompanhamento;
  notaInterna?: string | null;
  adminId: string;
}

/**
 * Mascara o endereço de e-mail para proteger a privacidade
 */
export function ofuscarEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***@***";
  return `${local.charAt(0)}***@${domain}`;
}

export class AdminRepository {
  /**
   * Cria um alerta PENDENTE quando o Lume encaminha um cuidador em crise.
   * O motivo é fixo: nunca inclui conteúdo do chat, classificação ou tipo ("zero acesso ao chat").
   * Não duplica se o cuidador já tem um alerta por resolver.
   */
  static async criarAlertaCriseLume(cuidadorId: string): Promise<void> {
    const aberto = await prisma.alertaRiscoCuidador.findFirst({
      where: { cuidadorId, estado: { not: EstadoAcompanhamento.RESOLVIDO } },
      select: { id: true },
    });
    if (aberto) return;

    await prisma.alertaRiscoCuidador.create({
      data: {
        cuidadorId,
        motivoAlerta: `Encaminhamento de crise no Lume em ${new Date().toLocaleDateString("pt-PT")}`,
        estado: EstadoAcompanhamento.PENDENTE,
      },
    });
  }

  /**
   * Executa o algoritmo de triagem sobre os registos de humor recentes dos cuidadores
   * e cria automaticamente alertas para quem apresenta sobrecarga severa
   */
  static async sincronizarAlertasRisco(): Promise<void> {
    const seteDiasAtras = new Date();
    seteDiasAtras.setDate(seteDiasAtras.getDate() - 7);

    // 1. Buscar cuidadores com os seus registos dos últimos 7 dias e alertas recentes
    const cuidadores = await prisma.utilizador.findMany({
      where: { role: Role.CUIDADOR },
      select: {
        id: true,
        registosHumor: {
          where: { dataHora: { gte: seteDiasAtras } },
          orderBy: { dataHora: "desc" },
        },
        alertasRecebidos: {
          orderBy: { dataDetecao: "desc" },
          take: 1,
          select: {
            id: true,
            estado: true,
            dataDetecao: true,
          },
        },
      },
    });

    for (const cuidador of cuidadores) {
      const ultimoAlerta = cuidador.alertasRecebidos[0];

      // Se já existe um alerta ativo em acompanhamento (PENDENTE, CONTACTADO, EM_ACOMPANHAMENTO), não duplica
      if (
        ultimoAlerta &&
        ultimoAlerta.estado !== EstadoAcompanhamento.RESOLVIDO
      ) {
        continue;
      }

      // Se o último alerta foi RESOLVIDO, apenas avalia novos registos criados após esse alerta
      const registos =
        ultimoAlerta && ultimoAlerta.estado === EstadoAcompanhamento.RESOLVIDO
          ? cuidador.registosHumor.filter(
              (r) => r.dataHora > ultimoAlerta.dataDetecao,
            )
          : cuidador.registosHumor;

      if (registos.length < 2) continue;

      const motivos: string[] = [];

      // Critério A: Humor médio <= 2 nos últimos registos
      const mediaHumor =
        registos.reduce((acc, r) => acc + pontuacaoHumor(r.nivel), 0) /
        registos.length;
      if (mediaHumor <= 2) {
        motivos.push(
          `Humor médio de ${mediaHumor.toFixed(1)}/5 nos últimos ${registos.length} registos`,
        );
      }

      // Critério B: Stress >= 4 em pelo menos 2 registos consecutivos
      let streakStress = 0;
      let maxStreakStress = 0;
      for (const r of registos) {
        if (r.nivelStress >= 4) {
          streakStress += 1;
          maxStreakStress = Math.max(maxStreakStress, streakStress);
        } else {
          streakStress = 0;
        }
      }

      if (maxStreakStress >= 2) {
        motivos.push(
          `Stress elevado (>= 4/5) em ${maxStreakStress} registos consecutivos`,
        );
      }

      // Se algum critério de risco foi atingido, cria novo alerta PENDENTE
      if (motivos.length > 0) {
        await prisma.alertaRiscoCuidador.create({
          data: {
            cuidadorId: cuidador.id,
            motivoAlerta: motivos.join(" | "),
            estado: EstadoAcompanhamento.PENDENTE,
          },
        });
      }
    }
  }

  /**
   * Lista os alertas de risco com filtros por estado (Por contactar, Contactados, Todos)
   */
  static async findAlertasRisco(filtroEstado?: string) {
    let whereEstado = {};

    if (filtroEstado === "por_contactar" || filtroEstado === "pendente") {
      whereEstado = { estado: EstadoAcompanhamento.PENDENTE };
    } else if (
      filtroEstado === "contactados" ||
      filtroEstado === "contactado"
    ) {
      whereEstado = {
        estado: {
          in: [
            EstadoAcompanhamento.CONTACTADO,
            EstadoAcompanhamento.EM_ACOMPANHAMENTO,
            EstadoAcompanhamento.RESOLVIDO,
          ],
        },
      };
    }

    return prisma.alertaRiscoCuidador.findMany({
      where: whereEstado,
      include: {
        cuidador: {
          select: {
            id: true,
            username: true,
            email: true,
            registosHumor: {
              orderBy: { dataHora: "desc" },
              take: 1,
              select: { dataHora: true },
            },
          },
        },
      },
      orderBy: { dataDetecao: "desc" },
    });
  }

  /**
   * Conta quantos cuidadores estão atualmente por contactar (PENDENTE)
   */
  static async countPorContactar(): Promise<number> {
    return prisma.alertaRiscoCuidador.count({
      where: { estado: EstadoAcompanhamento.PENDENTE },
    });
  }

  /**
   * Obtém o detalhe completo de um alerta e a evolução do humor nos últimos 14 dias
   */
  static async findAlertaDetailById(alertaId: string) {
    const quatorzeDiasAtras = new Date();
    quatorzeDiasAtras.setDate(quatorzeDiasAtras.getDate() - 13);
    quatorzeDiasAtras.setHours(0, 0, 0, 0);

    return prisma.alertaRiscoCuidador.findUnique({
      where: { id: alertaId },
      include: {
        cuidador: {
          select: {
            id: true,
            username: true,
            email: true,
            // Apenas métricas quantitativas de humor dos últimos 14 dias; zero acesso ao chat
            registosHumor: {
              where: { dataHora: { gte: quatorzeDiasAtras } },
              orderBy: { dataHora: "asc" },
              select: {
                id: true,
                dataHora: true,
                nivel: true,
                nivelStress: true,
              },
            },
            // Contexto clínico da pessoa cuidada para preparar apoio adequado (RF27)
            pessoasCuidadas: {
              select: {
                id: true,
                nome: true,
                idade: true,
                sexo: true,
                doencas: true,
                problemasFisicos: true,
                observacoesFisicas: true,
              },
            },
          },
        },
        admin: {
          select: {
            id: true,
            email: true,
          },
        },
      },
    });
  }

  /**
   * Atualiza o estado de acompanhamento e/ou nota interna de um alerta
   */
  static async updateAlertaRisco(
    alertaId: string,
    data: UpdateAlertaRiscoInput,
  ) {
    return prisma.$transaction(async (tx) => {
      if (data.estado && data.estado !== EstadoAcompanhamento.PENDENTE) {
        await tx.alertaRiscoCuidador.updateMany({
          where: { id: alertaId, contactadoEm: null },
          data: { contactadoEm: new Date() },
        });
      }
      return tx.alertaRiscoCuidador.update({
        where: { id: alertaId },
        data: {
          ...(data.estado !== undefined && { estado: data.estado }),
          ...(data.notaInterna !== undefined && {
            notaInterna: data.notaInterna?.trim() || null,
          }),
          adminId: data.adminId,
        },
      });
    });
  }
}
