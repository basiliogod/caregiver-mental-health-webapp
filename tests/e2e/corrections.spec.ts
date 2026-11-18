import { test, expect } from "@playwright/test";
import { signInAs } from "./session";

test.beforeEach(async ({ page }) => {
  await signInAs(page, "CUIDADOR");
  await page.addInitScript(() =>
    window.sessionStorage.setItem("cqc.wellbeing.scenario", "demo"),
  );
});

test("navegação alinhada, Voltar com 44px e cartões com espaçamento em mobile", async ({
  page,
}) => {
  for (const width of [320, 390, 440]) {
    await page.setViewportSize({ width, height: 956 });
    for (const route of ["/bem-estar", "/recursos"]) {
      await page.goto(route);
      await expect(page.locator("h1").first()).toBeVisible();
      const measurements = await page
        .locator(".nav-item")
        .evaluateAll((items) =>
          items.map((item) => {
            const icon = item
              .querySelector(".nav-icon")!
              .getBoundingClientRect();
            const label = item
              .querySelector(":scope > span:last-child")!
              .getBoundingClientRect();
            return {
              delta: Math.abs(
                icon.x + icon.width / 2 - label.x - label.width / 2,
              ),
              gap: label.y - icon.bottom,
            };
          }),
        );
      expect(
        measurements.every(
          (item) => item.delta < 1 && Math.abs(item.gap - 6) < 1,
        ),
      ).toBe(true);
      const back = await page
        .getByRole("link", { name: "Voltar", exact: true })
        .boundingBox();
      expect(back?.width).toBeGreaterThanOrEqual(44);
      expect(back?.height).toBeGreaterThanOrEqual(44);
    }
    await page.goto("/bem-estar/historico?period=week&anchor=2026-10-26");
    await expect(page.locator(".entry-card")).toHaveCount(5);
    const gap = await page
      .locator(".entry-card")
      .evaluateAll(
        (items) =>
          items[1].getBoundingClientRect().top -
          items[0].getBoundingClientRect().bottom,
      );
    expect(gap).toBeCloseTo(10, 0);
  }
});

test("fundos e contornos selecionados seguem os dez estados do Figma", async ({
  page,
}) => {
  await page.goto("/bem-estar/registar");
  const colors = [
    "rgb(254, 226, 226)",
    "rgb(255, 237, 213)",
    "rgb(254, 243, 199)",
    "rgb(220, 252, 231)",
    "rgb(187, 247, 208)",
  ];
  const borders = [
    "rgb(206, 103, 114)",
    "rgb(205, 136, 69)",
    "rgb(178, 138, 36)",
    "rgb(64, 151, 107)",
    "rgb(35, 136, 91)",
  ];
  for (let level = 0; level < 5; level++) {
    await page.getByRole("radio").nth(level).check();
    await expect(page.locator(".level-choice").nth(level)).toHaveCSS(
      "background-color",
      colors[level],
    );
    await expect(page.locator(".level-choice").nth(level)).toHaveCSS(
      "border-top-color",
      borders[level],
    );
  }
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  for (let level = 0; level < 5; level++) {
    await page.getByRole("radio").nth(level).check();
    await expect(page.locator(".level-choice").nth(level)).toHaveCSS(
      "background-color",
      colors[4 - level],
    );
    await expect(page.locator(".level-choice").nth(level)).toHaveCSS(
      "border-top-color",
      borders[4 - level],
    );
  }
});

test("destaques têm altura constante e Ver todos mantém o critério", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 956 });
  let reference = 0;
  for (const period of ["week", "month", "half-year"]) {
    await page.goto(`/bem-estar/evolucao?period=${period}&anchor=2026-10-26`);
    await expect(page.locator(".highlight-card")).toHaveCount(2);
    const box = await page.locator("[data-testid=highlights]").boundingBox();
    if (!reference) reference = box!.height;
    expect(box!.height).toBeCloseTo(reference, 0);
    expect(await page.locator(".highlight-date").count()).toBe(2);
    expect(
      await page
        .locator(".highlight-date")
        .evaluateAll((items) =>
          items.every((item) => item.scrollWidth <= item.clientWidth),
        ),
    ).toBe(true);
  }
  await page
    .getByRole("link", { name: "Ver todos: Humor mais positivo" })
    .click();
  await page.waitForURL("**/historico?**");
  await expect(page.locator(".badge-list").first()).toContainText("Humor 4/5");
  await expect(page.getByRole("status")).not.toContainText("0 registos");
});

const tooltipEntries = [
  {
    id: "tooltip-a",
    recordedAt: "2026-10-01T10:00:00Z",
    mood: 4,
    stress: 2,
    contextIds: [],
    note: "Consegui descansar um pouco.",
  },
  {
    id: "tooltip-b",
    recordedAt: "2026-10-03T10:00:00Z",
    mood: 2,
    stress: 4,
    contextIds: ["fatigue"],
    note: "Uma tarde com muitas tarefas.",
  },
  {
    id: "tooltip-c",
    recordedAt: "2026-10-27T10:00:00Z",
    mood: 3,
    stress: 3,
    contextIds: [],
    note: "Outro intervalo.",
  },
];
test("tooltip mensal ao passar o rato lista só os registos da semana e as notas", async ({
  page,
}) => {
  await page.addInitScript(
    (entries) =>
      localStorage.setItem(
        "cqc.wellbeing.v1",
        JSON.stringify({
          version: 1,
          preferences: ["week", "month", "quarter"],
          entries,
        }),
      ),
    tooltipEntries,
  );
  await page.goto("/bem-estar/evolucao?period=month&anchor=2026-10-26");
  await page
    .locator(".recharts-line-dots")
    .last()
    .locator("circle")
    .first()
    .hover();
  const tooltip = page.getByRole("tooltip", { name: "Dados do ponto" });
  await expect(tooltip).toBeVisible();
  await expect(tooltip.locator("li")).toHaveCount(2);
  await expect(tooltip).toContainText("Consegui descansar um pouco.");
  await expect(tooltip).toContainText("Uma tarde com muitas tarefas.");
  await expect(tooltip).not.toContainText("Outro intervalo.");
  await expect(tooltip).toContainText("3,0/5");
});

test.describe("toque no gráfico mensal", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("fixa o detalhe, permite ler notas e abrir o registo", async ({
    page,
  }) => {
    await page.addInitScript(
      (entries) =>
        localStorage.setItem(
          "cqc.wellbeing.v1",
          JSON.stringify({
            version: 1,
            preferences: ["week", "month", "quarter"],
            entries,
          }),
        ),
      tooltipEntries,
    );
    await page.goto("/bem-estar/evolucao?period=month&anchor=2026-10-26");
    await page
      .locator(".recharts-line-dots")
      .last()
      .locator("circle")
      .first()
      .tap();
    const popup = page.getByRole("dialog", {
      name: "Detalhe do ponto selecionado",
    });
    await expect(popup).toBeVisible();
    await expect(popup.locator("li")).toHaveCount(2);
    await popup
      .getByRole("link")
      .filter({ hasText: "Consegui descansar um pouco." })
      .click();
    await page.waitForURL("**/historico/tooltip-a?**");
    await expect(page.getByText("Consegui descansar um pouco.")).toBeVisible();
  });
});
