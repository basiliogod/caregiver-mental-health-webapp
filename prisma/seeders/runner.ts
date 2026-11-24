import type { Prisma, PrismaClient } from "../../src/generated/prisma/client";
import { criarContexto, type FactoryContext } from "../factories/context";
import { seedDatabase } from "./database.seeder";

/**
 * Valida a autorização ambiental antes de qualquer limpeza feita pelo executor.
 * @param env - Variáveis de ambiente. Aceita SEED_ENV development ou test e rejeita NODE_ENV production.
 * @returns Sem valor quando as condições são satisfeitas.
 * @throws Se o ambiente declarado bloquear a operação.
 * @remarks A ligação de destino é escolhida por DATABASE_URL e deve apontar para desenvolvimento ou testes.
 */
export function validarAmbienteSeed(
  env: { NODE_ENV?: string; SEED_ENV?: string } = process.env,
) {
  if (
    env.NODE_ENV === "production" ||
    !["development", "test"].includes(env.SEED_ENV ?? "")
  ) {
    throw new Error(
      "Seed bloqueado. Defina SEED_ENV=development ou test numa base de dados de demonstração. Produção é sempre bloqueada.",
    );
  }
}

/**
 * Confirma as invariantes do conjunto criado antes de permitir o commit.
 * @param db - Transação que contém todos os dados produzidos pelo seeder.
 * @returns Uma promessa concluída se as relações, os papéis e os indicadores forem coerentes.
 * @throws Se encontrar inconsistências, fazendo falhar a transação do executor.
 */
export async function validarDadosSeed(db: Prisma.TransactionClient) {
  const problemas = await db.$queryRaw<{ problema: string }[]>`
    SELECT 'conversa sem mensagens ou crise incoerente' AS problema FROM conversas c
    WHERE NOT EXISTS (SELECT 1 FROM mensagens m WHERE m."conversaId" = c.id)
      OR c."contemAlertaCrise" <> EXISTS (SELECT 1 FROM mensagens m WHERE m."conversaId" = c.id AND m."acionaEncaminhamento")
    UNION ALL
    SELECT 'recurso sem encaminhamento' FROM mensagens WHERE "recursoEncaminhadoId" IS NOT NULL AND NOT "acionaEncaminhamento"
    UNION ALL
    SELECT 'pessoa de outro cuidador' FROM conversas c JOIN pessoas_cuidadas p ON p.id = c."pessoaCuidadaId" WHERE p."cuidadorId" <> c."cuidadorId"
    UNION ALL
    SELECT 'role de cuidador inválido' FROM (
      SELECT "cuidadorId" FROM registos_humor UNION ALL SELECT "cuidadorId" FROM conversas
      UNION ALL SELECT "cuidadorId" FROM pessoas_cuidadas UNION ALL SELECT "cuidadorId" FROM configuracoes_lembrete
      UNION ALL SELECT "cuidadorId" FROM alertas_risco_cuidador
    ) r JOIN utilizadores u ON u.id = r."cuidadorId" WHERE u.role <> 'CUIDADOR'
    UNION ALL
    SELECT 'role de administrador inválido' FROM (
      SELECT "adminId" FROM recursos_apoio UNION ALL SELECT "adminId" FROM alertas_risco_cuidador
    ) r JOIN utilizadores u ON u.id = r."adminId" WHERE u.role <> 'ADMINISTRADOR'
    UNION ALL
    SELECT 'cronologia inválida' FROM mensagens m JOIN conversas c ON c.id = m."conversaId" WHERE m."dataHoraMensagem" < c."dataInicio"
  `;
  if (problemas.length)
    throw new Error(
      `Seed incoerente: ${problemas.map((p) => p.problema).join(", ")}`,
    );
}

/**
 * Substitui os dados aplicacionais pelo conjunto definido num seeder, de forma atómica.
 * @param prisma - Cliente ligado à base de desenvolvimento ou testes a povoar.
 * @param options - Seed, referência temporal e parâmetros de risco opcionais.
 * @param seeder - Função a executar após a limpeza. Por defeito, usa o conjunto principal.
 * @returns As quantidades finais de registos por modelo, após commit bem-sucedido.
 * @throws Se o ambiente estiver bloqueado, houver outro seed ativo ou a execução falhar.
 * @remarks Um seeder específico também substitui todos os dados aplicacionais. As migrações são preservadas.
 * @example
 * const totais = await executarSeed(prisma, {}, seedRecursos);
 */
export async function executarSeed(
  prisma: PrismaClient,
  options: Parameters<typeof criarContexto>[1] = {},
  seeder: (context: FactoryContext) => Promise<void> = seedDatabase,
) {
  validarAmbienteSeed();
  const context = await criarContexto(prisma, options);
  return prisma.$transaction(
    async (db) => {
      // Dois resets simultâneos poderiam misturar conjuntos. O bloqueio dura até ao commit ou rollback.
      const [lock] = await db.$queryRaw<
        { acquired: boolean }[]
      >`SELECT pg_try_advisory_xact_lock(20261116, 1) AS acquired`;
      if (!lock.acquired)
        throw new Error("Já existe um seed em execução nesta base de dados.");
      // Os registos dependentes são removidos primeiro para respeitar as chaves estrangeiras.
      await db.mensagem.deleteMany();
      await db.exercicioAlivio.deleteMany();
      await db.conversa.deleteMany();
      await db.problemaFisico.deleteMany();
      await db.pessoaCuidada.deleteMany();
      await db.registoHumor.deleteMany();
      await db.configuracaoLembrete.deleteMany();
      await db.alertaRiscoCuidador.deleteMany();
      await db.recursoApoio.deleteMany();
      await db.utilizador.deleteMany();
      await seeder({ ...context, db });
      await validarDadosSeed(db);
      return {
        utilizadores: await db.utilizador.count(),
        pessoasCuidadas: await db.pessoaCuidada.count(),
        problemasFisicos: await db.problemaFisico.count(),
        registosHumor: await db.registoHumor.count(),
        lembretes: await db.configuracaoLembrete.count(),
        conversas: await db.conversa.count(),
        mensagens: await db.mensagem.count(),
        exercicios: await db.exercicioAlivio.count(),
        recursos: await db.recursoApoio.count(),
        alertas: await db.alertaRiscoCuidador.count(),
      };
    },
    // shortcut: 10 min porque o seed faz milhares de queries sequenciais e, contra uma BD remota (ex.: Neon), a latência ultrapassa os 2 min; reduzir se o seed passar a usar inserções em lote.
    { timeout: 600_000, maxWait: 10_000 },
  );
}
