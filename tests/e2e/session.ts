import type { Page } from "@playwright/test";
import { SignJWT } from "jose";
import { randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import type { App } from "./fixtures";

// Accounts and sessions belong to the isolated test server and schema.
export async function signInAs(
  page: Page,
  role: "CUIDADOR" | "ADMINISTRADOR",
  app: App,
): Promise<void> {
  const userId = randomUUID();
  const email = `${userId}@example.test`;
  await app.sql.query(
    'INSERT INTO utilizadores (id,email,"passwordHash",role,username) VALUES ($1,$2,$3,$4,$1)',
    [userId, email, await hash(app.password, 10), role],
  );
  const token = await new SignJWT({ userId, email, role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(app.jwtSecret));
  await page.context().addCookies([
    { name: "cqc_session", value: token, url: app.url },
  ]);
}
