import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { test, expect } from "./fixtures";

type Page = import("@playwright/test").Page;

// Com Cache Components as rotas visitadas ficam no DOM, escondidas (Activity):
// os seletores que não usam a árvore de acessibilidade filtram os visíveis.
const texto = (page: Page, value: string | RegExp) =>
  page.getByText(value).filter({ visible: true });
const campo = (page: Page, nome: string) =>
  page.getByLabel(nome, { exact: true }).filter({ visible: true });
const consentimento = (page: Page) =>
  page.getByRole("checkbox", {
    name: "Li e aceito a forma como os meus dados emocionais são usados.",
  });
const criar = (page: Page) =>
  page
    .getByRole("button", { name: "Criar conta", exact: true })
    .filter({ visible: true });

test("registo de cuidador: validação, criação e entrada na aplicação", async ({
  app,
  page,
}, info) => {
  const local = `registo.${randomUUID().slice(0, 8)}`;
  const email = `${local}@example.test`;

  // Do login para o registo.
  await page.goto("/login");
  await page.getByRole("link", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/registo$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Criar conta");
  await expect(campo(page, "Email")).toHaveAttribute("placeholder", "exemplo@email.com");
  await expect(texto(page, "Usa pelo menos 8 caracteres.")).toBeVisible();
  await expect(consentimento(page)).not.toBeChecked();
  expect(
    (await new AxeBuilder({ page }).include("main").analyze()).violations,
  ).toEqual([]);
  await page.screenshot({ path: info.outputPath("m0-criar-conta.png") });

  // Sem dados: todos os erros, com o foco no primeiro campo.
  await criar(page).click();
  await expect(texto(page, "Indica o teu email.")).toBeVisible();
  await expect(texto(page, "A palavra-passe tem de ter pelo menos 8 caracteres.")).toBeVisible();
  await expect(texto(page, "Repete a palavra-passe.")).toBeVisible();
  await expect(texto(page, /tens de aceitar como os teus dados são usados/)).toBeVisible();
  await expect(campo(page, "Email")).toBeFocused();
  await expect(campo(page, "Email")).toHaveAttribute("aria-invalid", "true");
  expect(
    (await new AxeBuilder({ page }).include("main").analyze()).violations,
  ).toEqual([]);
  await page.screenshot({ path: info.outputPath("m0-criar-conta-erros.png") });

  // Corrigir campo a campo: cada erro desaparece ao alterar o campo.
  await campo(page, "Email").fill("maria@email");
  await expect(texto(page, "Indica o teu email.")).toHaveCount(0);
  await campo(page, "Palavra-passe").fill("segredo-forte");
  await campo(page, "Confirmar palavra-passe").fill("segredo-fraco");
  await texto(page, "Li e aceito a forma como os meus dados emocionais são usados.").click();
  await expect(consentimento(page)).toBeChecked();
  await criar(page).click();
  await expect(texto(page, /Indica um email válido/)).toBeVisible();
  await expect(texto(page, "As palavras-passe não coincidem.")).toBeVisible();
  await expect(campo(page, "Email")).toBeFocused();
  await campo(page, "Email").fill(email);
  await campo(page, "Confirmar palavra-passe").fill("segredo-forte");

  // Criar a conta: a sessão fica iniciada e o cuidador entra no Início.
  await criar(page).click();
  await expect(page).toHaveURL(/\/inicio$/);
  await expect(texto(page, new RegExp(`Olá, ${local.replace(".", "\\.")}!`))).toBeVisible();
  const criado = await app.sql.query(
    'SELECT role, username, "consentimentoAnonimizacao" AS consentimento FROM utilizadores WHERE email=$1',
    [email],
  );
  expect(criado.rows).toEqual([
    { role: "CUIDADOR", username: local, consentimento: true },
  ]);

  // Com sessão, o registo reencaminha para o Início.
  await page.goto("/registo");
  await expect(page).toHaveURL(/\/inicio$/);

  // Um segundo registo com o mesmo email é recusado no campo do email.
  expect((await page.request.post("/api/auth/logout")).ok()).toBe(true);
  await page.goto("/registo");
  // Navegação completa: espera pela hidratação antes de interagir.
  await page.waitForLoadState("networkidle");
  await campo(page, "Email").fill(email.toUpperCase());
  await campo(page, "Palavra-passe").fill("outra-palavra");
  await campo(page, "Confirmar palavra-passe").fill("outra-palavra");
  await consentimento(page).check();
  await criar(page).click();
  await expect(texto(page, /Já existe uma conta com este email/)).toBeVisible();
  await expect(campo(page, "Email")).toBeFocused();
  await expect(page).toHaveURL(/\/registo$/);

  // "Já tens conta? Entrar" volta ao login.
  await page.getByRole("link", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("nomes de utilizador derivados do email não colidem", async ({ app, page }) => {
  const base = `dup${randomUUID().slice(0, 6)}`;
  for (const dominio of ["a.test", "b.test"]) {
    const resposta = await page.request.post("/api/auth/register", {
      data: {
        email: `${base}@${dominio}`,
        password: "palavra-passe-segura",
        consentimentoAnonimizacao: true,
      },
    });
    expect(resposta.status()).toBe(201);
    await page.request.post("/api/auth/logout");
  }
  const nomes = await app.sql.query(
    "SELECT username FROM utilizadores WHERE email LIKE $1 ORDER BY email",
    [`${base}@%`],
  );
  expect(nomes.rows.map((r) => r.username)).toEqual([base, `${base}2`]);
});
