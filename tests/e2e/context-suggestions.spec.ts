import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

async function contextsStep(page: Page, mood: string, stress: string) {
  await page.goto("/bem-estar/registar");
  await page.getByRole("radio", { name: mood, exact: true }).check();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("radio", { name: stress, exact: true }).check();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "O que contribuiu?" })).toBeVisible();
}

test("sugestões preservam escolhas entre grupos, passos e falha de gravação", async ({ account, page }) => {
  expect(account.id).toBeTruthy();
  await contextsStep(page, "Bem", "Baixo");
  await expect(page.getByRole("checkbox")).toHaveCount(10);
  await expect(page.getByRole("checkbox", { name: "Cansaço", exact: true })).toHaveCount(0);
  await page.getByRole("checkbox", { name: "Descanso", exact: true }).focus();
  await page.getByRole("checkbox", { name: "Descanso", exact: true }).press("Space");
  await expect(page.getByRole("checkbox", { name: "Descanso", exact: true })).toBeChecked();
  const expand = page.getByRole("button", { name: "Ver todos os contextos" });
  await expect(expand).toHaveAttribute("aria-expanded", "false");
  await expand.focus();
  await expand.press("Enter");
  await expect(page.getByRole("checkbox")).toHaveCount(20);
  await expect(page.getByRole("checkbox", { name: "Outro (positivo)", exact: true })).toHaveCount(1);
  await expect(page.getByRole("checkbox", { name: "Outro (negativo)", exact: true })).toHaveCount(1);
  await page.getByRole("checkbox", { name: "Cansaço", exact: true }).check();
  await page.getByRole("button", { name: "Ver sugestões" }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(11);
  await page.locator("#note").fill("Contextos positivos e dificuldades no mesmo momento");

  await page.getByRole("button", { name: "Voltar ao passo anterior" }).click();
  await page.getByRole("radio", { name: "Elevado", exact: true }).check();
  await page.getByRole("button", { name: "Voltar ao passo anterior" }).click();
  await page.getByRole("radio", { name: "Mal", exact: true }).check();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(11);
  await expect(page.getByRole("checkbox", { name: "Descanso", exact: true })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Cansaço", exact: true })).toBeChecked();
  await expect(page.locator("#note")).toHaveValue("Contextos positivos e dificuldades no mesmo momento");

  let failed = false;
  await page.route("**/bem-estar/registar", async route => {
    if (route.request().method() === "POST" && !failed) {
      failed = true;
      await route.abort();
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Guardar registo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Não foi possível guardar" })).toBeVisible();
  await page.getByRole("button", { name: "Voltar ao registo", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Descanso", exact: true })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Cansaço", exact: true })).toBeChecked();
  await expect(page.locator("#note")).toHaveValue("Contextos positivos e dificuldades no mesmo momento");
  await page.getByRole("button", { name: "Guardar registo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Registo guardado!" })).toBeVisible();
  const records = (await (await page.request.get("/api/humor")).json()).registos;
  expect(records).toHaveLength(1);
  expect(records[0].tagsContexto).toEqual(["DESCANSO", "CANSACO"]);
  await page.getByRole("link", { name: "Ver registo", exact: true }).click();
  await expect(page.getByText("Descanso", { exact: true })).toBeVisible();
  await expect(page.getByText("Cansaço", { exact: true })).toBeVisible();
  await page.goto("/bem-estar/historico?scope=all&context=DESCANSO");
  await expect(page.getByRole("link", { name: /Ver registo de/ })).toHaveCount(1);
  await page.getByRole("button", { name: "Filtrar", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Contexto", exact: true })).toHaveValue("DESCANSO");
  await expect(page.getByRole("option", { name: "Melhoria da pessoa cuidada", exact: true })).toHaveCount(1);
});

test("API grava todos os contextos positivos e preserva os contextos antigos", async ({ account, page }) => {
  expect(account.id).toBeTruthy();
  const catalog = await (await page.request.get("/api/humor/catalogo")).json();
  const positive = catalog.contexts.filter((c: { group: string }) => c.group === "positive");
  expect(positive).toHaveLength(10);
  const tags = positive.map((c: { id: string }) => c.id);
  const response = await page.request.post("/api/humor", {
    data: { nivel: "BOM", nivelStress: 2, tagsContexto: [...tags, "CANSACO", "OUTRO"] },
  });
  expect(response.status()).toBe(201);
  const record = (await response.json()).registo;
  expect(record.tagsContexto).toEqual([...tags, "CANSACO", "OUTRO"]);
  for (const id of tags) {
    const filtered = await (await page.request.get(`/api/humor?context=${id}`)).json();
    expect(filtered.registos.map((r: { id: string }) => r.id)).toEqual([record.id]);
  }
});

test("casos mistos e neutros mostram ambos e permitem guardar sem contextos", async ({ account, page }) => {
  expect(account.id).toBeTruthy();
  for (const [mood, stress] of [["Bem", "Elevado"], ["Mal", "Baixo"], ["Assim-assim", "Moderado"]]) {
    await contextsStep(page, mood, stress);
    await expect(page.getByRole("checkbox")).toHaveCount(20);
    await expect(page.getByRole("button", { name: "Ver todos os contextos" })).toHaveCount(0);
  }
  await page.getByRole("button", { name: "Guardar registo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Registo guardado!" })).toBeVisible();
  expect((await (await page.request.get("/api/humor")).json()).registos[0].tagsContexto).toEqual([]);
});

test("Outro positivo e negativo têm descrições independentes e persistentes", async ({ account, page }) => {
  expect(account.id).toBeTruthy();
  await contextsStep(page, "Bem", "Elevado");
  const positive = page.getByRole("checkbox", { name: "Outro (positivo)", exact: true });
  const negative = page.getByRole("checkbox", { name: "Outro (negativo)", exact: true });
  const positiveText = page.getByRole("textbox", { name: "Outro contexto positivo (opcional)", exact: true });
  const negativeText = page.getByRole("textbox", { name: "Outro contexto negativo (opcional)", exact: true });
  await expect(positiveText).toHaveCount(0);
  await expect(negativeText).toHaveCount(0);
  await positive.check();
  await positiveText.fill("Celebração em família");
  await expect(negativeText).toHaveCount(0);
  await negative.check();
  await negativeText.fill("Interrupções durante o descanso");
  await positive.uncheck();
  await expect(positiveText).toHaveCount(0);
  await positive.check();
  await expect(positiveText).toHaveValue("Celebração em família");
  await expect(negativeText).toHaveValue("Interrupções durante o descanso");
  await page.locator("#note").fill("Nota independente dos contextos");
  await page.getByRole("button", { name: "Voltar ao passo anterior" }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(positiveText).toHaveValue("Celebração em família");
  let failed = false;
  await page.route("**/bem-estar/registar", async route => {
    if (route.request().method() === "POST" && !failed) {
      failed = true;
      await route.abort();
    } else await route.continue();
  });
  await page.getByRole("button", { name: "Guardar registo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Não foi possível guardar" })).toBeVisible();
  await page.getByRole("button", { name: "Voltar ao registo", exact: true }).click();
  await expect(positiveText).toHaveValue("Celebração em família");
  await expect(negativeText).toHaveValue("Interrupções durante o descanso");
  await page.getByRole("button", { name: "Guardar registo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Registo guardado!" })).toBeVisible();
  await expect(page.getByText("Outro (positivo): Celebração em família", { exact: true })).toBeVisible();
  await expect(page.getByText("Outro (negativo): Interrupções durante o descanso", { exact: true })).toBeVisible();
  const record = (await (await page.request.get("/api/humor")).json()).registos[0];
  expect(record.outroContextoPositivo).toBe("Celebração em família");
  expect(record.outroContextoNegativo).toBe("Interrupções durante o descanso");
  expect(record.notasOpcionais).toBe("Nota independente dos contextos");
  await page.getByRole("link", { name: "Ver registo", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/bem-estar/historico/${record.id}$`));
  await page.reload();
  await expect(page.getByText("Outro (positivo): Celebração em família", { exact: true })).toBeVisible();
  await expect(page.getByText("Outro (negativo): Interrupções durante o descanso", { exact: true })).toBeVisible();
  await page.goto("/bem-estar/historico?scope=all&q=Celebração");
  await expect(page.getByRole("link", { name: /Ver registo de/ })).toHaveCount(1);
  await page.goto("/bem-estar/historico?scope=all&q=Interrupções");
  await expect(page.getByRole("link", { name: /Ver registo de/ })).toHaveCount(1);
});

test("desmarcar Outro não guarda a descrição em rascunho", async ({ account, page }) => {
  expect(account.id).toBeTruthy();
  await contextsStep(page, "Bem", "Baixo");
  const other = page.getByRole("checkbox", { name: "Outro (positivo)", exact: true });
  await other.check();
  await page.getByRole("textbox", { name: "Outro contexto positivo (opcional)", exact: true }).fill("Não guardar esta descrição");
  await other.uncheck();
  await page.getByRole("button", { name: "Guardar registo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Registo guardado!" })).toBeVisible();
  const record = (await (await page.request.get("/api/humor")).json()).registos[0];
  expect(record.tagsContexto).toEqual([]);
  expect(record.outroContextoPositivo).toBeNull();
  expect(record.outroContextoNegativo).toBeNull();
});

for (const theme of ["light", "dark"]) test(`contextos em telemóvel e acessibilidade ${theme}`, async ({ account, page }) => {
  expect(account.id).toBeTruthy();
  await page.addInitScript(t => localStorage.setItem("theme", t), theme);
  await contextsStep(page, "Bem", "Baixo");
  await page.getByRole("checkbox", { name: "Outro (positivo)", exact: true }).check();
  await page.getByRole("textbox", { name: "Outro contexto positivo (opcional)", exact: true }).fill("Um momento especial");
  for (const width of [320, 390, 440]) {
    await page.setViewportSize({ width, height: 956 });
    for (const expanded of [false, true]) {
      if (expanded) await page.getByRole("button", { name: "Ver todos os contextos" }).click();
      const groups = expanded ? ["Contextos positivos", "Dificuldades"] : ["Contextos positivos"];
      for (const name of groups) {
        const chips = page.getByRole("group", { name, exact: true }).locator(".context-chip");
        await expect(chips).toHaveCount(10);
        const previous = await chips.nth(8).boundingBox();
        const other = await chips.nth(9).boundingBox();
        expect(other!.y).toBe(previous!.y);
        expect(other!.x).toBeGreaterThan(previous!.x);
        expect(other!.width).toBeLessThanOrEqual(previous!.width + 1);
      }
      if (expanded) {
        await page.getByRole("checkbox", { name: "Outro (negativo)", exact: true }).check();
        await page.getByRole("textbox", { name: "Outro contexto negativo (opcional)", exact: true }).fill("Um contratempo");
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: `test-results/contexts-${theme}-${width}-${expanded ? "all" : "suggested"}.png`, fullPage: true });
      if (expanded) {
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        await page.getByRole("checkbox", { name: "Outro (negativo)", exact: true }).uncheck();
        await page.getByRole("button", { name: "Ver sugestões" }).click();
      }
    }
  }
});
