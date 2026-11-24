import { prisma } from "@/lib/prisma";
import { CategoriaMemoria, OrigemMemoria } from "@/generated/prisma/client";
import {
  DIAS_ASSUNTO_EM_ABERTO,
  MAX_MEMORIAS_CONTA,
  VERSAO_INFORMACAO,
  calcularExpiracao,
  selecionarParaContexto,
  type PropostaMemoria,
} from "@/lib/lume/memoria";
import { normalizar } from "@/lib/lume/risco";

export interface OrigemDaMemoria {
  pessoaCuidadaId?: string | null;
  conversaOrigemId?: string | null;
  mensagemOrigemId?: string | null;
}

/**
 * Memória do Lume. Todas as operações filtram por cuidadorId; nunca se aceita outro cuidador
 * vindo do cliente. As memórias expiradas são apagadas quando se lê (sem tarefa agendada).
 */
export class MemoriaRepository {
  static async obterPreferencias(cuidadorId: string) {
    const p = await prisma.preferenciasMemoria.findUnique({
      where: { cuidadorId },
    });
    return {
      ativa: p?.ativa ?? false,
      versaoInformacao: p?.versaoInformacao ?? VERSAO_INFORMACAO,
    };
  }

  /** Desativar suspende leitura e escrita, mas não apaga as memórias já guardadas. */
  static async definirAtiva(cuidadorId: string, ativa: boolean) {
    await prisma.preferenciasMemoria.upsert({
      where: { cuidadorId },
      create: {
        cuidadorId,
        ativa,
        versaoInformacao: VERSAO_INFORMACAO,
        ativadaEm: ativa ? new Date() : null,
      },
      update: ativa
        ? { ativa: true, versaoInformacao: VERSAO_INFORMACAO, ativadaEm: new Date() }
        : { ativa: false },
    });
  }

  static async listar(cuidadorId: string) {
    await prisma.memoriaLume.deleteMany({
      where: { cuidadorId, expiraEm: { lte: new Date() } },
    });
    return prisma.memoriaLume.findMany({
      where: { cuidadorId },
      orderBy: { atualizadoEm: "desc" },
      select: {
        id: true,
        categoria: true,
        texto: true,
        origem: true,
        criadoEm: true,
        atualizadoEm: true,
        expiraEm: true,
        pessoaCuidadaId: true,
        pessoaCuidada: { select: { nome: true } },
      },
    });
  }

  /** Memórias a enviar ao modelo; vazio se a memória estiver desativada. */
  static async listarParaContexto(
    cuidadorId: string,
    pessoaCuidadaId: string | null,
  ) {
    const { ativa } = await this.obterPreferencias(cuidadorId);
    if (!ativa) return [];
    return selecionarParaContexto(
      await this.listar(cuidadorId),
      pessoaCuidadaId,
    );
  }

  /**
   * Assunto em aberto mais recente (últimos 7 dias, geral ou da pessoa escolhida), se a memória
   * estiver ativa. Não apaga: quem o usa apaga-o depois de abrir a conversa.
   */
  static async encontrarAssuntoEmAberto(
    cuidadorId: string,
    pessoaCuidadaId: string | null,
  ) {
    const { ativa } = await this.obterPreferencias(cuidadorId);
    if (!ativa) return null;
    const desde = new Date(Date.now() - DIAS_ASSUNTO_EM_ABERTO * 24 * 60 * 60 * 1000);
    return prisma.memoriaLume.findFirst({
      where: {
        cuidadorId,
        categoria: CategoriaMemoria.ASSUNTO_EM_ABERTO,
        expiraEm: { gt: new Date() },
        atualizadoEm: { gte: desde },
        OR: [{ pessoaCuidadaId: null }, { pessoaCuidadaId }],
      },
      orderBy: { atualizadoEm: "desc" },
      select: { id: true, texto: true },
    });
  }

  /**
   * Guarda propostas já validadas. Confirma dentro da transação que a memória continua ativa,
   * respeita o limite por conta (sem apagar nada em silêncio) e ignora textos repetidos.
   */
  static async criarExtraidas(
    cuidadorId: string,
    propostas: PropostaMemoria[],
    origem: OrigemDaMemoria,
  ): Promise<number> {
    if (propostas.length === 0) return 0;

    return prisma.$transaction(async (tx) => {
      const prefs = await tx.preferenciasMemoria.findUnique({
        where: { cuidadorId },
      });
      if (!prefs?.ativa) return 0;

      const existentes = await tx.memoriaLume.findMany({
        where: { cuidadorId, expiraEm: { gt: new Date() } },
        select: { texto: true },
      });
      const vistos = new Set(existentes.map((e) => normalizar(e.texto)));
      let espaco = MAX_MEMORIAS_CONTA - existentes.length;

      const novas: PropostaMemoria[] = [];
      for (const p of propostas) {
        const chave = normalizar(p.texto);
        if (espaco <= 0) break;
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        espaco--;
        novas.push(p);
      }
      if (novas.length === 0) return 0;

      await tx.memoriaLume.createMany({
        data: novas.map((p) => ({
          cuidadorId,
          categoria: p.categoria,
          texto: p.texto,
          origem: OrigemMemoria.EXTRAIDA,
          expiraEm: calcularExpiracao(),
          pessoaCuidadaId: origem.pessoaCuidadaId ?? null,
          conversaOrigemId: origem.conversaOrigemId ?? null,
          mensagemOrigemId: origem.mensagemOrigemId ?? null,
        })),
      });
      return novas.length;
    });
  }

  /** Edição pelo cuidador: passa a EDITADA e renova o prazo. */
  static async editar(id: string, cuidadorId: string, texto: string) {
    const { count } = await prisma.memoriaLume.updateMany({
      where: { id, cuidadorId },
      data: {
        texto,
        origem: OrigemMemoria.EDITADA,
        expiraEm: calcularExpiracao(),
      },
    });
    return count > 0;
  }

  static async apagar(id: string, cuidadorId: string) {
    const { count } = await prisma.memoriaLume.deleteMany({
      where: { id, cuidadorId },
    });
    return count > 0;
  }

  static async apagarTodas(cuidadorId: string) {
    const { count } = await prisma.memoriaLume.deleteMany({
      where: { cuidadorId },
    });
    return count;
  }
}
