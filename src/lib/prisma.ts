import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaConstructor: typeof PrismaClient | undefined;
};

function createPrismaClient() {
  const schema = connectionString ? new URL(connectionString).searchParams.get("schema") ?? "public" : "public";
  const adapter = new PrismaPg({ connectionString }, { schema });

  if (process.env.CQC_E2E === "1" && process.env.CQC_E2E_QUERY_METRICS === "1") {
    const client = new PrismaClient({ adapter, log: [{ emit: "event", level: "query" }, "error"] });
    client.$on("query", event => {
      // Test-only counters: never emit SQL, parameters or personal information.
      const category = event.query.includes('"preferencias_bem_estar"') ? "preferences"
        : event.query.includes('"registos_humor"') && /^\s*SELECT\b/i.test(event.query)
          ? /\bCOUNT\s*\(/i.test(event.query) ? "existence" : "records"
          : null;
      if (category) process.stdout.write(`CQC_QUERY_METRIC ${category}\n`);
    });
    return client;
  }

  return new PrismaClient({
    adapter,
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

const cachedClient = process.env.NODE_ENV !== "production" ? globalForPrisma.prisma : undefined;
// Regenerating Prisma changes its constructor. Keep connections across ordinary
// hot reloads, but never reuse a client built from an older generated model.
export const prisma = cachedClient && globalForPrisma.prismaConstructor === PrismaClient
  ? cachedClient
  : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaConstructor = PrismaClient;
  if (cachedClient && cachedClient !== prisma) {
    void cachedClient.$disconnect().catch(() => {
      console.warn("Não foi possível fechar a instância Prisma anterior.");
    });
  }
}
