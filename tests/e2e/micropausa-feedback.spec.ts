import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./fixtures";

// Avaliação da micropausa: as opções usam as figuras de humor, não emojis.
for (const theme of ["light", "dark"]) {
  test(`avaliação da micropausa com figuras de humor e acessibilidade ${theme}`, async ({ account, page }, testInfo) => {
    expect(account.id).toBeTruthy();
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/lume/micropausa");
    await page.getByRole("button", { name: "Iniciar respiração" }).filter({ visible: true }).click();
    await page.getByRole("button", { name: "Terminar micropausa" }).filter({ visible: true }).click();

    for (const nome of ["Melhor", "Igual", "Pior"]) {
      await expect(page.getByRole("button", { name: new RegExp(`^${nome}`) }).filter({ visible: true })).toBeVisible();
    }
    const figuras = page.locator("button[aria-pressed] img.asset").filter({ visible: true });
    await expect(figuras).toHaveCount(3);
    await expect(figuras.nth(0)).toHaveAttribute("src", "/assets/cqc/imgMoodIconGood.svg");
    await expect(figuras.nth(1)).toHaveAttribute("src", "/assets/cqc/imgMoodIconNeutral.svg");
    await expect(figuras.nth(2)).toHaveAttribute("src", "/assets/cqc/imgMoodIconSad.svg");

    await expect.poll(() => figuras.evaluateAll((imgs) => imgs.every((i) => (i as HTMLImageElement).complete && (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`avaliacao-${theme}.png`) });
    const resultado = await new AxeBuilder({ page }).analyze();
    expect(resultado.violations).toEqual([]);
  });
}
