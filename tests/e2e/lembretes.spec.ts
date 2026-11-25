import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { test, expect } from "./fixtures";

type Page = import("@playwright/test").Page;

// Com Cache Components as rotas visitadas ficam no DOM, escondidas (Activity):
// os seletores que não usam a árvore de acessibilidade filtram os visíveis.
const toast = (page: Page) =>
  page.locator(".app-toast").filter({ visible: true });
const cartao = (page: Page) =>
  page.locator(".lembrete-card").filter({ visible: true }).first();
const hora = (page: Page, n: number) =>
  page.getByRole("combobox", { name: `Horário ${n}`, exact: true });
// Textos do cartão do formulário, que acompanham o que está definido no ecrã.
const resumo = (page: Page) =>
  page.locator(".lembrete-textos p").filter({ visible: true });
const titulo = (page: Page) =>
  page.locator(".lembrete-textos h2").filter({ visible: true });
const nome = (page: Page) =>
  page.getByRole("textbox", { name: "Nome do lembrete" });
const texto = (page: Page, value: string) =>
  page.getByText(value).filter({ visible: true });

test("ciclo completo de um lembrete: criar, pausar, editar e eliminar", async ({
  account,
  page,
}, testInfo) => {
  expect(account.id).toBeTruthy();
  const shot = (name: string) =>
    page.screenshot({ path: testInfo.outputPath(`${name}.png`) });

  // Lista vazia.
  await page.goto("/lembretes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lembretes");
  await expect(texto(page, "Ainda não tens lembretes")).toBeVisible();
  await expect(page.locator('.nav-item[aria-current="page"]')).toHaveText(
    "Lembretes",
  );

  // Criar: um horário por omissão, às 09:00, escolhido numa lista.
  await page.getByRole("link", { name: "+ Novo lembrete" }).click();
  await expect(page).toHaveURL(/\/lembretes\/novo$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Novo lembrete",
  );
  await expect(
    page.getByRole("switch", { name: "Ativar lembretes" }),
  ).toBeChecked();
  await expect(page.getByRole("radio", { name: "Diária" })).toBeChecked();
  await expect(nome(page)).toHaveValue("");
  await expect(titulo(page)).toHaveText("Pausa de 2 minutos");
  await expect(hora(page, 1)).toHaveValue("09:00");
  await expect(hora(page, 1).locator("option")).toHaveCount(48);
  await expect(resumo(page)).toHaveText("Diária · 09:00");
  await expect(hora(page, 2)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Remover horário 1" }),
  ).toHaveCount(0);
  await hora(page, 1).selectOption("09:30");
  // Um horário acrescentado começa nas 09:00 (a hora por omissão, livre).
  await page.getByRole("button", { name: "+ Adicionar horário" }).click();
  await expect(hora(page, 2)).toHaveValue("09:00");
  await expect(resumo(page)).toHaveText("Diária · 09:00 e 09:30");
  // Uma hora já usada não pode ser escolhida noutra linha.
  await expect(hora(page, 2).locator('option[value="09:30"]')).toBeDisabled();
  expect(
    (await new AxeBuilder({ page }).include("main").analyze()).violations,
  ).toEqual([]);
  await shot("m5-criar");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();

  await expect(page).toHaveURL(/\/lembretes$/);
  await expect(toast(page)).toContainText("Lembretes guardados");
  await expect(cartao(page)).toContainText("Pausa de 2 minutos");
  await expect(cartao(page)).toContainText("Diária · 09:00 e 09:30");
  expect(
    (await new AxeBuilder({ page }).include("main").analyze()).violations,
  ).toEqual([]);
  await shot("m5-lista");

  // Pausar a partir da lista persiste.
  await cartao(page).getByRole("switch").click();
  await expect(toast(page)).toContainText("Lembrete em pausa");
  await page.reload();
  await expect(cartao(page).getByRole("switch")).not.toBeChecked();
  await expect(cartao(page)).toContainText("Em pausa");

  // Editar: nome, frequência personalizada e horários.
  await page.getByRole("link", { name: /Editar lembrete/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Editar lembrete",
  );
  await expect(
    page.getByRole("switch", { name: "Ativar lembretes" }),
  ).not.toBeChecked();
  // O nome pode ser alterado; em branco volta ao nome por omissão.
  await expect(nome(page)).toHaveValue("Pausa de 2 minutos");
  await nome(page).fill("   ");
  await expect(titulo(page)).toHaveText("Pausa de 2 minutos");
  await nome(page).fill("Caminhada ao fim do dia");
  await expect(titulo(page)).toHaveText("Caminhada ao fim do dia");
  await page.getByRole("radio", { name: "Personalizada" }).click();
  await expect(resumo(page)).toHaveText(
    "Sem dias escolhidos · 09:00 e 09:30 · Em pausa",
  );
  await page.getByRole("button", { name: "Guardar alterações" }).click();
  await expect(texto(page, "Escolhe pelo menos um dia.")).toBeVisible();
  await page.getByRole("button", { name: "Segunda-feira" }).click();
  await page.getByRole("button", { name: "Quarta-feira" }).click();
  await expect(hora(page, 1)).toHaveValue("09:00");
  await expect(hora(page, 2)).toHaveValue("09:30");
  await page.getByRole("button", { name: "Remover horário 2" }).click();
  await expect(hora(page, 2)).toHaveCount(0);

  // Até 4 horários: depois o botão de adicionar dá lugar a um aviso.
  const adicionar = page.getByRole("button", { name: "+ Adicionar horário" });
  for (let i = 0; i < 3; i++) await adicionar.click();
  await expect(hora(page, 2)).toHaveValue("10:00");
  await expect(hora(page, 3)).toHaveValue("11:00");
  await expect(hora(page, 4)).toHaveValue("12:00");
  await expect(adicionar).toHaveCount(0);
  await expect(texto(page, "Atingiste o máximo de 4 horários.")).toBeVisible();
  await page.getByRole("button", { name: "Remover horário 1" }).click();
  await expect(hora(page, 1)).toHaveValue("10:00");
  await expect(adicionar).toBeVisible();
  await page.getByRole("switch", { name: "Ativar lembretes" }).click();
  await expect(resumo(page)).toHaveText("Seg e Qua · 10:00, 11:00 e 12:00");
  await shot("m5-editar");
  await page.getByRole("button", { name: "Guardar alterações" }).click();
  await expect(toast(page)).toContainText("Lembretes guardados");
  await expect(cartao(page)).toContainText("Seg e Qua · 10:00, 11:00 e 12:00");
  await expect(cartao(page).getByRole("switch")).toBeChecked();
  await expect(cartao(page)).toContainText("Caminhada ao fim do dia");

  // Eliminar com confirmação. Ao reabrir, o formulário mostra o que se guardou.
  await page.getByRole("link", { name: /Editar lembrete/ }).click();
  await expect(nome(page)).toHaveValue("Caminhada ao fim do dia");
  await page.getByRole("button", { name: "Eliminar lembrete" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("Eliminar este lembrete?");
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "Eliminar lembrete" }).click();
  await dialog.getByRole("button", { name: "Eliminar" }).click();
  await expect(page).toHaveURL(/\/lembretes$/);
  await expect(toast(page)).toContainText("Lembrete eliminado");
  await expect(texto(page, "Ainda não tens lembretes")).toBeVisible();
});

test("um horário antigo fora da lista é mantido na edição", async ({
  account,
  page,
  app,
}) => {
  const id = randomUUID();
  await app.sql.query(
    'INSERT INTO configuracoes_lembrete (id,ativo,"frequenciaDias",descricao,horarios,"cuidadorId") VALUES ($1,true,$2,$3,$4,$5)',
    [id, [1, 2, 3, 4, 5], "Beber água", ["09:10", "16:00"], account.id],
  );
  await page.goto(`/lembretes/${id}/editar`);
  await expect(hora(page, 1)).toHaveValue("09:10");
  await expect(hora(page, 2)).toHaveValue("16:00");
});

test("um lembrete de outro cuidador não pode ser editado", async ({
  account,
  page,
  app,
}) => {
  const outro = randomUUID();
  await app.sql.query(
    'INSERT INTO utilizadores (id,email,"passwordHash",role,username) VALUES ($1,$2,$3,$4,$1)',
    [outro, `${outro}@example.test`, "x", "CUIDADOR"],
  );
  const lembrete = randomUUID();
  await app.sql.query(
    'INSERT INTO configuracoes_lembrete (id,ativo,"frequenciaDias",descricao,horarios,"cuidadorId") VALUES ($1,true,$2,$3,$4,$5)',
    [lembrete, [1, 2, 3, 4, 5], "Pausa alheia", ["09:00"], outro],
  );
  expect(account.id).not.toBe(outro);
  await page.goto(`/lembretes/${lembrete}/editar`);
  // A página é transmitida em streaming: o 404 chega como a UI de not-found.
  await expect(texto(page, "This page could not be found.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Eliminar lembrete" }),
  ).toHaveCount(0);
  await page.goto("/lembretes");
  await expect(page.getByText("Pausa alheia")).toHaveCount(0);
});
