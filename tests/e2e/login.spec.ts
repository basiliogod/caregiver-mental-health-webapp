import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { signInAs } from "./session";

/*
 * Login único para cuidadores e administradores. O endpoint de login é
 * simulado: devolve o papel e emite a sessão de teste, sem base de dados.
 */
test.skip(
  process.env.NEXT_PUBLIC_ADMIN_PREVIEW === "true",
  "modo de pré-visualização ativo",
);

const LOGIN_URL = /localhost:3000\/login(\?.*)?$/;

async function mockLogin(page: Page) {
  await page.route("**/api/auth/login", async (route) => {
    const { email, password } = route.request().postDataJSON();
    const role =
      password !== "certa"
        ? null
        : email === "admin@exemplo.pt"
          ? "ADMINISTRADOR"
          : email === "cuidador@exemplo.pt"
            ? "CUIDADOR"
            : null;
    if (!role)
      return route.fulfill({
        status: 401,
        json: {
          error: "Credenciais inválidas. Verifique o e-mail e a palavra-passe.",
        },
      });
    await signInAs(page, role);
    return route.fulfill({ json: { user: { id: "u1", email, role } } });
  });
}

async function fill(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Palavra-passe").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    window.sessionStorage.setItem("cqc.wellbeing.scenario", "demo"),
  );
  await mockLogin(page);
});

test("as duas áreas exigem sessão e usam a mesma página de login", async ({
  page,
}) => {
  for (const route of ["/bem-estar", "/admin/recursos", "/admin/login"]) {
    await page.goto(route);
    await expect(page).toHaveURL(LOGIN_URL);
    await expect(
      page.getByRole("heading", { name: "Iniciar sessão" }),
    ).toBeVisible();
  }
});

test("o cuidador entra na área de bem-estar", async ({ page }) => {
  await page.goto("/login");
  await fill(page, "cuidador@exemplo.pt", "certa");
  await expect(page).toHaveURL(/\/bem-estar$/);
  // Com sessão, voltar ao login reencaminha para a área do papel.
  await page.goto("/login");
  await expect(page).toHaveURL(/\/bem-estar$/);
  // O cuidador não entra no painel de administração.
  await page.goto("/admin/recursos");
  await expect(page).toHaveURL(/\/bem-estar$/);
});

test("o administrador entra no painel e regressa ao destino pedido", async ({
  page,
}) => {
  await page.goto("/login?next=%2Fadmin%2Fcuidadores-risco");
  await fill(page, "admin@exemplo.pt", "certa");
  await expect(page).toHaveURL(/\/admin\/cuidadores-risco$/);
  await page.goto("/bem-estar");
  await expect(page).toHaveURL(/\/admin\/recursos$/);
});

test("um destino de outra área ou externo é ignorado", async ({ page }) => {
  await page.goto("/login?next=%2F%2Fexemplo.com");
  await fill(page, "cuidador@exemplo.pt", "certa");
  await expect(page).toHaveURL(/localhost:3000\/bem-estar$/);
});

test("credenciais inválidas mostram o erro e mantêm o login", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveText(
    "Introduz o email e a palavra-passe.",
  );
  await fill(page, "cuidador@exemplo.pt", "errada");
  await expect(page.locator("form").getByRole("alert")).toContainText("Credenciais inválidas");
  await expect(page).toHaveURL(LOGIN_URL);
  await expect(page.getByLabel("Palavra-passe")).toHaveValue("errada");
});

test("o cuidador termina a sessão a partir do perfil", async ({ page }) => {
  await signInAs(page, "CUIDADOR");
  await page.goto("/perfil");
  await page.getByRole("button", { name: "Terminar sessão" }).click();
  await expect(page).toHaveURL(LOGIN_URL);
  await page.goto("/bem-estar");
  await expect(page).toHaveURL(LOGIN_URL);
});

test("acessibilidade do login nos dois temas", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    await page.goto("/login");
    await page.evaluate((value) => localStorage.setItem("theme", value), theme);
    await page.reload();
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.locator("form").getByRole("alert")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(results.violations.map((v) => ({ theme, id: v.id }))).toEqual([]);
  }
});
