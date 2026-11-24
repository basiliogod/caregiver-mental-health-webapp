import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function getCuidador() {
  const session = await getCurrentSession();
  if (!session) return null;
  return prisma.utilizador.findFirst({
    where: { id: session.userId, role: "CUIDADOR" },
    select: { id: true, username: true },
  });
}
