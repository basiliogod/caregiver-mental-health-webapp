import { test, expect } from "@playwright/test";
import { signInAs } from "./session";

test.beforeEach(async ({ page }) => {
  await signInAs(page, "CUIDADOR");
  await page.addInitScript(() =>
    window.sessionStorage.setItem("cqc.wellbeing.scenario", "demo"),
  );
});
import AxeBuilder from "@axe-core/playwright";

test("acessibilidade nos dois temas e foco do painel", async ({ page }) => {
  test.setTimeout(120000);
  for (const theme of ["light", "dark"]) {
    await page.goto("/bem-estar");
    await page.evaluate((value) => localStorage.setItem("theme", value), theme);
    await page.reload();
    for (const route of [
      "/bem-estar",
      "/bem-estar/registar",
      "/bem-estar/evolucao",
      "/bem-estar/padroes",
      "/bem-estar/historico/demo-2026-10-28",
    ]) {
      await page.goto(route);
      await expect(page.locator("h1").first()).toBeVisible();
      if (route === "/bem-estar/registar")
        await page
          .getByRole("radio", { name: "Muito bem", exact: true })
          .check();
      await page.evaluate(() => document.fonts.ready);
      const results = await new AxeBuilder({ page })
        .include("#conteudo")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        results.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
      ).toEqual([]);
    }
  }
  await page.goto("/bem-estar/evolucao");
  await page
    .getByRole("button", { name: "Personalizar", exact: false })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});
