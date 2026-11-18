import { expect, test } from "@playwright/test";
import { signInAs } from "./session";

test.beforeEach(async ({ page }) => {
  await signInAs(page, "CUIDADOR");
  await page.addInitScript(() =>
    window.sessionStorage.setItem("cqc.wellbeing.scenario", "demo"),
  );
});

test("histórico abre no mês atual, navega e partilha o mês com a evolução", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-11-11T12:00:00Z") });
  await page.goto("/bem-estar/historico");
  await expect(
    page.getByRole("button", { name: "novembro de 2026", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Sem registos neste mês" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mês anterior", exact: true }).click();
  await expect(page).toHaveURL(/period=month&anchor=2026-10-01/);
  await expect(
    page.getByRole("button", { name: "outubro de 2026", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".entry-card")).not.toHaveCount(0);
  await page
    .getByRole("button", { name: "outubro de 2026", exact: true })
    .click();
  await page.getByLabel("Mês e ano").fill("2026-09");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/anchor=2026-09-01/);
  await page.getByRole("link", { name: "Ver a minha evolução" }).click();
  await expect(page).toHaveURL(/evolucao\?period=month&anchor=2026-09-01/);
  await expect(page.locator(".chart-frame")).toBeVisible();
  await expect(
    page.locator("p").filter({ hasText: /^1 set\. – 30 set\. de 2026$/ }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".chart-frame")).toBeVisible();
  await page
    .getByRole("link", { name: "Ver histórico", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("button", { name: "setembro de 2026", exact: true }),
  ).toBeVisible();
});

test("vista mensal sem referência usa o mês atual e Todos remove o filtro", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-11-11T12:00:00Z") });
  await page.goto("/bem-estar/evolucao?period=month");
  await expect(
    page.getByRole("heading", { name: "Sem registos neste mês" }),
  ).toBeVisible();
  await page.goto("/bem-estar/historico");
  await page.getByRole("button", { name: "Limpar", exact: true }).click();
  await expect(page).toHaveURL(/scope=all/);
  await expect(page.locator(".entry-card")).not.toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Escolher mês", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mês seguinte", exact: true }).click();
  await expect(page).not.toHaveURL(/scope=all/);
  await expect(
    page.getByRole("button", { name: "dezembro de 2026", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Sem registos neste mês" }),
  ).toBeVisible();
});

test("tooltip permanece dentro do ecrã e volta ao hover depois de fechar", async ({
  page,
}) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 956 });
    await page.goto("/bem-estar/evolucao?period=month&anchor=2026-10-26");
    const dots = page.locator(".recharts-line-dots").last().locator("circle");
    for (const index of [0, 4]) {
      await dots.nth(index).hover();
      const tooltip = page.getByRole("tooltip", { name: "Dados do ponto" });
      await expect(tooltip).toBeVisible();
      const bounds = await tooltip.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.y).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
      expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(956);
    }
    await dots.first().click();
    const pinned = page
      .locator(".recharts-tooltip-wrapper")
      .getByRole("dialog", { name: "Detalhe do ponto selecionado" });
    await expect(pinned).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(pinned).toHaveCount(0);
    await dots.last().hover();
    await expect(
      page.getByRole("tooltip", { name: "Dados do ponto" }),
    ).toBeVisible();
  }
});

test.describe("área de toque", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 320, height: 956 },
  });
  test("seleciona perto do marcador sem exigir acertar no círculo", async ({
    page,
  }) => {
    await page.goto("/bem-estar/evolucao?period=month&anchor=2026-10-26");
    const dot = page
      .locator(".recharts-line-dots")
      .last()
      .locator("circle")
      .first();
    await dot.scrollIntoViewIfNeeded();
    const bounds = await dot.boundingBox();
    await page.touchscreen.tap(
      bounds!.x + bounds!.width / 2 + 18,
      bounds!.y + bounds!.height / 2 + 10,
    );
    await expect(
      page.locator(".recharts-tooltip-wrapper").getByRole("dialog"),
    ).toBeVisible();
  });
});
