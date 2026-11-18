import { test, expect } from "./fixtures";

// Percurso do painel em modo de pré-visualização (NEXT_PUBLIC_ADMIN_PREVIEW):
// o login não é validado e não há base de dados.
test.skip(
  process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_ADMIN_PREVIEW !== "true",
  "requer NEXT_PUBLIC_ADMIN_PREVIEW=true",
);

test("painel em pré-visualização: entrar, navegar e sair", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin\/recursos$/);
  await expect(
    page.getByRole("heading", { name: "Recursos do diretório" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Linha de apoio psicológico" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Ver cuidadores em risco" }).click();
  await expect(
    page.getByRole("heading", { name: "Cuidadores em risco" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Todos" }).click();
  await expect(
    page.locator("a.admin-card").filter({ visible: true }),
  ).toHaveCount(4);

  await page.locator("a.admin-card").filter({ visible: true }).first().click();
  await expect(page.getByText("a***@email.com")).toBeVisible();
  await expect(
    page.locator(".mood-bars li").filter({ visible: true }),
  ).toHaveCount(14);
  await page.getByRole("button", { name: "Marcar como contactado" }).click();
  await expect(page.locator(".admin-toast")).toContainText(
    "Marcado como contactado",
  );

  // "Sair" devolve o utilizador à página de login, em qualquer lista.
  for (const list of ["recursos", "cuidadores-risco"]) {
    await page.goto(`/admin/${list}`);
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Iniciar sessão" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/admin\/recursos$/);
  }
});
