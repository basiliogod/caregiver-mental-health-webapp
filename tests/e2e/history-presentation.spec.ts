import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./fixtures";

for (const theme of ["light", "dark"]) test(`Histórico mantém filtros ao ordenar e apresenta rótulos e ícones ${theme}`, async ({ account, page }) => {
  expect(account.id).toBeTruthy();
  await page.addInitScript(t => localStorage.setItem("theme", t), theme);
  const ids: string[] = [];
  for (const day of ["2026-11-17", "2026-11-18"]) {
    const response = await page.request.post("/api/humor", {
      data: { nivel: "BOM", nivelStress: 2, tagsContexto: ["CANSACO"], notasOpcionais: "Ordem de teste", dataHora: `${day}T12:00:00Z` },
    });
    expect(response.status()).toBe(201);
    ids.push((await response.json()).registo.id);
  }
  await page.request.post("/api/humor", {
    data: { nivel: "BOM", nivelStress: 2, tagsContexto: ["DESCANSO"], notasOpcionais: "Não corresponde à pesquisa", dataHora: "2026-11-19T12:00:00Z" },
  });
  await page.setViewportSize({ width: 390, height: 956 });
  await page.goto("/bem-estar/historico?period=month&anchor=2026-11-01&q=ordem&context=CANSACO&order=desc");
  const records = page.getByRole("link", { name: /Ver registo de/ });
  await expect(records).toHaveCount(2);
  await expect(records.first()).toHaveAttribute("href", new RegExp(`/bem-estar/historico/${ids[1]}\\?`));
  await expect(page.getByRole("textbox", { name: "Pesquisar por data, contexto ou nota" })).toHaveAttribute("placeholder", "Pesquisar por data, contexto ou nota…");
  const ascending = page.getByRole("button", { name: "Data: ordenar pelos mais antigos", exact: true });
  await expect(ascending).toHaveText("Data");
  await expect(ascending.locator("svg.lucide-arrow-down")).toHaveCount(1);
  await ascending.click();
  await expect(page).toHaveURL(/order=asc/);
  await expect(records.first()).toHaveAttribute("href", new RegExp(`/bem-estar/historico/${ids[0]}\\?`));
  const params = new URL(page.url()).searchParams;
  expect(params.get("anchor")).toBe("2026-11-01");
  expect(params.get("period")).toBe("month");
  expect(params.get("q")).toBe("ordem");
  expect(params.get("context")).toBe("CANSACO");
  const descending = page.getByRole("button", { name: "Data: ordenar pelos mais recentes", exact: true });
  await expect(descending.locator("svg.lucide-arrow-up")).toHaveCount(1);
  await descending.click();
  await expect(page).toHaveURL(/order=desc/);
  await expect(records.first()).toHaveAttribute("href", new RegExp(`/bem-estar/historico/${ids[1]}\\?`));
  await page.getByRole("button", { name: "Filtrar", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Humor baixo (1–2)", exact: true })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Stress elevado (4–5)", exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Contexto", exact: true })).toHaveValue("CANSACO");
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: `test-results/history-presentation-${theme}.png`, fullPage: true });
});
