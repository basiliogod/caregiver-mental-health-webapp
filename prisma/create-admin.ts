/**
 * Cria (ou promove) uma conta de administrador.
 * Uso: npx tsx prisma/create-admin.ts <email> <palavra-passe>
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Role } from "../src/generated/prisma/client";

async function main() {
  const [email, password] = process.argv.slice(2);
  if (!email?.includes("@") || !password) {
    console.error(
      "Uso: npx tsx prisma/create-admin.ts <email> <palavra-passe com 8+ caracteres>",
    );
    process.exit(1);
  }
  const prisma = new PrismaClient({
    adapter: new PrismaPg(
      new Pool({ connectionString: process.env.DATABASE_URL }),
    ),
  });
  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await prisma.utilizador.upsert({
    where: { email: email.toLowerCase().trim() },
    update: { passwordHash, role: Role.ADMINISTRADOR },
    create: {
      email: email.toLowerCase().trim(),
      passwordHash,
      role: Role.ADMINISTRADOR,
    },
  });
  console.log(`Administrador pronto: ${admin.email}`);
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
