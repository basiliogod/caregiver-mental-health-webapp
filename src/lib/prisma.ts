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
