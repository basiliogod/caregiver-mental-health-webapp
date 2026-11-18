import "dotenv/config";
import type { Page } from "@playwright/test";
import { SignJWT } from "jose";

/*
 * Sessão de teste sem base de dados: um JWT assinado com JWT_SECRET, guardado
 * no mesmo cookie que o login real emite. Chega para passar as proteções das
 * áreas do cuidador e do administrador.
 */
export async function signInAs(
  page: Page,
  role: "CUIDADOR" | "ADMINISTRADOR",
): Promise<void> {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET required");
  const token = await new SignJWT(
    role === "ADMINISTRADOR"
      ? { userId: "admin-1", email: "admin@exemplo.pt", role }
      : { userId: "cuidador-1", email: "cuidador@exemplo.pt", role },
  )
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(secret));
  await page
    .context()
    .addCookies([
      { name: "cqc_session", value: token, url: "http://localhost:3000" },
    ]);
}
