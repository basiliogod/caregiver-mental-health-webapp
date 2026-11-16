import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { executarSeed, validarAmbienteSeed } from "./seeders/runner";

/**
 * Executa o seed configurado no Prisma a partir das variáveis do ambiente.
 * @returns Uma promessa concluída após apresentar os totais e libertar o cliente Prisma.
 * @throws Se a configuração for inválida ou o executor falhar. O ponto de entrada termina com código 1.
 */
async function main() {
  validarAmbienteSeed();
  if (!process.env.DATABASE_URL)
    throw new Error("DATABASE_URL não está definida.");
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    const referencia = process.env.SEED_REFERENCE_DATE
      ? new Date(process.env.SEED_REFERENCE_DATE)
      : undefined;
    const seed = process.env.SEED_RANDOM
      ? Number(process.env.SEED_RANDOM)
      : undefined;
    if (seed !== undefined && !Number.isInteger(seed))
      throw new Error("SEED_RANDOM deve ser inteiro.");
    const risco = {
      janelaDias: Number(process.env.SEED_RISK_WINDOW_DAYS ?? 7),
      humorMaximo: Number(process.env.SEED_RISK_MOOD_MAX ?? 2),
      stressMinimo: Number(process.env.SEED_RISK_STRESS_MIN ?? 4),
      diasConsecutivos: Number(process.env.SEED_RISK_CONSECUTIVE_DAYS ?? 3),
      diasAusencia: Number(process.env.SEED_RISK_ABSENCE_DAYS ?? 14),
    };
    console.table(await executarSeed(prisma, { referencia, seed, risco }));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "O seed falhou.");
  process.exitCode = 1;
});
