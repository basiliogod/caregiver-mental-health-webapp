import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { test, expect } from "./fixtures";

type Page = import("@playwright/test").Page;

// Com Cache Components as rotas visitadas ficam no DOM, escondidas (Activity):
// os seletores que não usam a árvore de acessibilidade filtram os visíveis.
const texto = (page: Page, value: string | RegExp) =>
  page.getByText(value).filter({ visible: true });
const sugestao = (page: Page, acao: string) =>
  page.getByRole("link", { name: acao, exact: true });
const composer = (page: Page) =>
  page.getByRole("textbox", { name: "Mensagem para o Lume" });

test("início: boas-vindas, sugestões ajustadas e atalhos para os módulos", async ({
  account,
  app,
  page,
}, testInfo) => {
  const shot = (name: string) =>
    page.screenshot({ path: testInfo.outputPath(`${name}.png`) });
  const nome = `Ana-${account.id.slice(0, 6)}`;
  await app.sql.query("UPDATE utilizadores SET username=$1 WHERE id=$2", [
    nome,
    account.id,
  ]);

  // A raiz da aplicação leva ao Início, sem botão de retroceder.
  await page.goto("/");
  await expect(page).toHaveURL(/\/inicio$/);
  await expect(page.locator('.nav-item[aria-current="page"]')).toHaveText(
    "Início",
  );
  await expect(page.getByRole("link", { name: "Voltar" })).toHaveCount(0);
  await expect(
    texto(page, `Olá, ${nome}! Eu sou o Lume. Como te sentes hoje? Podes escrever-me aqui.`),
  ).toBeVisible();
  // Sem registos: convites gerais.
  await expect(
    texto(page, "Que tal registarmos como te sentes? Demora menos de 15 segundos."),
  ).toBeVisible();
  await expect(
    texto(page, "Que tal uma pequena pausa? Respiramos juntos durante 2 minutos?"),
  ).toBeVisible();
  await expect(composer(page)).toHaveAttribute("placeholder", "Escreva ao Lume…");
  expect(
    (await new AxeBuilder({ page }).include("main").analyze()).violations,
  ).toEqual([]);

  // Depois de um registo cansado, o Lume repara e ajusta as sugestões.
  await app.sql.query(
    `INSERT INTO registos_humor (id,"dataHora",nivel,"nivelStress","tagsContexto","cuidadorId")
     VALUES ($1,now(),'BAIXO',3,ARRAY['CANSACO']::"ContextoHumor"[],$2)`,
    [randomUUID(), account.id],
  );
  await page.reload();
  await expect(
    texto(page, "Reparei que andas cansado/a. Respiramos juntos durante 2 minutos?"),
  ).toBeVisible();
  await expect(texto(page, /^Já registaste como te sentes hoje\./)).toBeVisible();
  await shot("m1-inicio");

  // Cada sugestão abre o módulo certo; o separador ativo acompanha.
  const destinos: [string, RegExp][] = [
    ["Registar como me sinto", /\/bem-estar\/registar$/],
    ["Começar pausa", /\/lume\/micropausa$/],
    ["Ver o meu painel", /\/bem-estar$/],
    ["Ver recursos de apoio", /\/recursos$/],
  ];
  for (const [acao, url] of destinos) {
    await page.goto("/inicio");
    await sugestao(page, acao).click();
    await expect(page).toHaveURL(url);
  }
  await expect(page.locator('.nav-item[aria-current="page"]')).toHaveText(
    "Recursos",
  );

  // A marca do cabeçalho volta ao Início.
  await page.getByRole("link", { name: "Cuidar de Quem Cuida — Início" }).click();
  await expect(page).toHaveURL(/\/inicio$/);

  // Escrever ao Lume: vazio não envia; com texto abre o Lume com a mensagem.
  await page.getByRole("button", { name: "Enviar ao Lume" }).click();
  await expect(page).toHaveURL(/\/inicio$/);
  await composer(page).fill("Hoje estou mesmo cansada");
  await composer(page).press("Enter");
  await expect(page).toHaveURL(/\/lume\?mensagem=Hoje\+estou\+mesmo\+cansada$/);
  await expect(
    texto(page, /A tua mensagem fica pronta a enviar quando iniciares a conversa: “Hoje estou mesmo cansada”/),
  ).toBeVisible();
});
