import { Faker, pt_PT, en } from "@faker-js/faker";
import { PrismaClient, Prisma, Role } from "../../src/generated/prisma/client";
import { hashPassword } from "../../src/lib/password";
import { diaLisboa } from "../../src/lib/datas";
/**
 * Expõe o utilitário partilhado para agrupar eventos pelo dia civil em Lisboa.
 * @param date - Instante a converter para o calendário local.
 * @returns O dia no formato YYYY-MM-DD.
 */
export { diaLisboa } from "../../src/lib/datas";

/** Palavra-passe comum às contas de demonstração, destinada a desenvolvimento e testes. */
export const PASSWORD_TESTE = (process.env.SEED_PASSWORD ?? (() => { throw new Error("SEED_PASSWORD required"); })());

/** Limiares configuráveis para construir e validar cenários de risco de demonstração. */
export interface ParametrosRisco {
  /** Número de dias da janela de avaliação do histórico recente. */
  janelaDias: number;
  /** Média máxima de humor, na escala de 1 a 5, para o cenário de humor baixo. */
  humorMaximo: number;
  /** Média diária mínima de stress, na escala de 1 a 5, para contar um dia de risco. */
  stressMinimo: number;
  /** Mínimo de dias distintos com humor baixo ou dias consecutivos com stress elevado. */
  diasConsecutivos: number;
  /** Número mínimo de dias sem registos para o cenário de ausência prolongada. */
  diasAusencia: number;
}

/** Valores iniciais de demonstração. A calibração clínica exige validação própria. */
export const RISCO_DEMONSTRACAO: ParametrosRisco = {
  janelaDias: 7,
  humorMaximo: 2,
  stressMinimo: 4,
  diasConsecutivos: 3,
  diasAusencia: 14,
};

/** Recursos partilhados pelas factories durante uma execução. */
export interface FactoryContext {
  /** Cliente Prisma ou transação em que as escritas devem ocorrer. */
  db: PrismaClient | Prisma.TransactionClient;
  /** Instância Faker com locale português e sequência aleatória partilhada. */
  faker: Faker;
  /** Instante de referência para construir cronologias reproduzíveis. */
  referencia: Date;
  /** Hash bcrypt da palavra-passe de demonstração, preparado uma vez por execução. */
  passwordHash: string;
  /** Parâmetros utilizados pelos estados de risco e pela validação dos alertas. */
  risco: ParametrosRisco;
}

/**
 * Prepara Faker em pt_PT, a referência temporal e o hash usados pelas factories.
 * O inglês serve de fallback para dados indisponíveis no locale português.
 * @param db - Cliente Prisma utilizado para iniciar transações quando necessário.
 * @param options - Seed numérica, data de referência e limiares de demonstração opcionais.
 * @returns O contexto partilhado. A mesma seed e referência reproduzem os dados de domínio.
 * @throws Se a data ou os parâmetros de risco forem inválidos.
 * @remarks O salt bcrypt faz variar o hash entre execuções.
 */
export async function criarContexto(
  db: PrismaClient,
  options: {
    seed?: number;
    referencia?: Date;
    risco?: Partial<ParametrosRisco>;
  } = {},
): Promise<FactoryContext> {
  const faker = new Faker({ locale: [pt_PT, en] });
  faker.seed(options.seed ?? 20261116);
  const referencia = options.referencia ?? new Date("2026-11-16T12:00:00Z");
  if (!Number.isFinite(referencia.getTime()))
    throw new Error("Data de referência inválida.");
  const risco = { ...RISCO_DEMONSTRACAO, ...options.risco };
  if (
    !Number.isInteger(risco.janelaDias) ||
    risco.janelaDias < 1 ||
    !Number.isInteger(risco.diasConsecutivos) ||
    risco.diasConsecutivos < 1 ||
    risco.diasConsecutivos > risco.janelaDias ||
    !Number.isInteger(risco.diasAusencia) ||
    risco.diasAusencia < 1 ||
    !Number.isFinite(risco.humorMaximo) ||
    !Number.isFinite(risco.stressMinimo) ||
    risco.humorMaximo < 1 ||
    risco.humorMaximo > 5 ||
    risco.stressMinimo < 1 ||
    risco.stressMinimo > 5
  ) {
    throw new Error("Parâmetros de risco de demonstração inválidos.");
  }
  return {
    db,
    faker,
    referencia,
    risco,
    passwordHash: await hashPassword(PASSWORD_TESTE),
  };
}

/**
 * Agrupa a criação de registos e relações na transação do chamador ou numa nova.
 * @typeParam T - Tipo do resultado da operação.
 * @param context - Contexto da factory, com cliente ou transação Prisma.
 * @param work - Operação que recebe o contexto transacional para todas as escritas.
 * @returns O resultado da operação. Uma falha é propagada ao responsável pela transação.
 */
export async function atomic<T>(
  context: FactoryContext,
  work: (context: FactoryContext) => Promise<T>,
): Promise<T> {
  if ("$transaction" in context.db) {
    return context.db.$transaction((db) => work({ ...context, db }), {
      timeout: 120_000,
    });
  }
  return work(context);
}

/**
 * Confirma o papel de um utilizador antes de o associar a dados do domínio.
 * As chaves estrangeiras asseguram a existência do utilizador, mas permitem ambos os papéis.
 * @param context - Contexto em que a relação será criada.
 * @param id - Identificador do utilizador existente.
 * @param role - Papel exigido pela relação.
 * @returns O utilizador validado.
 * @throws Se o utilizador estiver ausente ou tiver um papel incompatível.
 */
export async function exigirRole(
  context: FactoryContext,
  id: string,
  role: Role,
) {
  const user = await context.db.utilizador.findUnique({ where: { id } });
  if (!user || user.role !== role)
    throw new Error(`O utilizador ${id} deve ter role ${role}.`);
  return user;
}

/**
 * Situa um evento num dia anterior ao da referência, segundo o calendário de Lisboa.
 * @param context - Contexto que fornece a data de referência.
 * @param dias - Número de dias a recuar. Zero conserva o instante de referência.
 * @returns Uma nova data, ao meio-dia UTC nos dias anteriores.
 */
export function diasAntes(context: FactoryContext, dias: number): Date {
  if (dias === 0) return new Date(context.referencia);
  // Meio-dia UTC conserva o dia civil em Lisboa, incluindo mudanças de hora.
  const date = new Date(`${diaLisboa(context.referencia)}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - dias);
  return date;
}
