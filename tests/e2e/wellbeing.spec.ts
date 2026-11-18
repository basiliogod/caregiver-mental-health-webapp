import { test, expect } from "@playwright/test";
import { signInAs } from "./session";

test.beforeEach(async ({ page }) => {
  await signInAs(page, "CUIDADOR");
  await page.addInitScript(() =>
    window.sessionStorage.setItem("cqc.wellbeing.scenario", "demo"),
  );
});

test("registar, persistir, consultar e apagar com confirmação", async ({
  page,
}) => {
  await page.goto("/bem-estar/registar");
  await expect(
    page.getByRole("button", { name: "Continuar", exact: true }),
  ).toBeDisabled();
  await page.getByRole("radio", { name: "Muito bem", exact: true }).check();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("radio", { name: "Baixo", exact: true }).check();
  await page.getByRole("button", { name: "Voltar ao passo anterior" }).click();
  await expect(
    page.getByRole("radio", { name: "Muito bem", exact: true }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(
    page.getByRole("radio", { name: "Baixo", exact: true }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("checkbox", { name: "Cansaço", exact: true }).check();
  await page
    .getByRole("checkbox", { name: "Falta de sono", exact: true })
    .check();
  await page
    .getByLabel("Se quiseres, acrescenta uma nota")
    .fill("Nota de verificação funcional");
  await page
    .getByRole("button", { name: "Guardar registo", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Registo guardado!" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Evolução", exact: true }).click();
  await page.waitForURL("**/evolucao?**");
  await expect(
    page.getByRole("heading", { name: "Já tens um registo" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Ver registo", exact: true }).click();
  await page.waitForURL("**/historico/**");
  const url = page.url();
  await page.reload();
  await expect(page.getByText("Nota de verificação funcional")).toBeVisible();
  await page
    .getByRole("button", { name: "Apagar registo", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Manter registo", exact: true })
    .click();
  await expect(page.getByText("Nota de verificação funcional")).toBeVisible();
  await page
    .getByRole("button", { name: "Apagar registo", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Sim, apagar registo", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Registo apagado", exact: true }),
  ).toBeVisible();
  await page.goto(url);
  await expect(
    page.getByRole("heading", { name: "Registo indisponível" }),
  ).toBeVisible();
});

test("histórico combina filtros e preserva a seleção no detalhe", async ({
  page,
}) => {
  await page.goto("/bem-estar/historico?period=week&anchor=2026-10-26");
  await expect(page.getByRole("status")).toContainText("5 registos");
  await page
    .getByRole("textbox", { name: "Pesquisar por data ou contexto" })
    .fill("cansaco");
  await expect(page.getByRole("status")).toContainText("3 registos");
  await page.getByRole("button", { name: "Filtrar", exact: false }).click();
  await page.getByRole("checkbox", { name: "Stress elevado" }).check();
  await page.getByRole("button", { name: "Aplicar filtros" }).click();
  await expect(page.getByRole("status")).toContainText("2 registos");
  await page
    .getByRole("link", { name: "Ver registo de", exact: false })
    .first()
    .click();
  await page.getByRole("link", { name: "Voltar aos registos" }).click();
  await expect(page.getByRole("status")).toContainText("2 registos");
  await page
    .getByRole("textbox", { name: "Pesquisar por data ou contexto" })
    .fill("sem-correspondencia");
  await expect(
    page.getByRole("heading", { name: "Nenhum registo encontrado" }),
  ).toBeVisible();
});

test("evolução, tabela acessível, dia, padrões e preferências", async ({
  page,
}) => {
  await page.goto("/bem-estar/evolucao");
  await expect(page.getByText("3,2", { exact: true })).toBeVisible();
  await page.locator(".recharts-line-dot").first().click();
  await expect(
    page.getByRole("dialog", { name: "Detalhe do ponto selecionado" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Fechar detalhe do ponto" }).click();
  await page.getByText("Consultar dados do gráfico", { exact: true }).click();
  await page.getByRole("link", { name: "Seg", exact: true }).click();
  await page.waitForURL("**/dia/**");
  await expect(
    page.getByRole("heading", { name: "segunda-feira", exact: false }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Voltar à evolução" }).click();
  await page.getByRole("link", { name: "Ver padrões", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Padrões do período" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Voltar ao painel" }).click();
  await page
    .getByRole("button", { name: "Personalizar", exact: false })
    .click();
  await page
    .getByRole("button", { name: "Experimentar um exemplo personalizado" })
    .click();
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "2 semanas", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "2 semanas", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Personalizar", exact: false })
    .click();
  await page
    .getByRole("button", { name: "Repor predefinições", exact: false })
    .click();
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "2 semanas", exact: true }),
  ).toBeVisible();
});

test("cenários vazio, um registo e falha de leitura recuperável", async ({
  page,
}) => {
  await page.goto("/bem-estar/historico?scenario=empty");
  await expect(
    page.getByRole("heading", { name: "Ainda não há registos" }),
  ).toBeVisible();
  await page.goto("/bem-estar/evolucao?scenario=one");
  await expect(
    page.getByRole("heading", { name: "Já tens um registo" }),
  ).toBeVisible();
  await page.goto("/bem-estar/evolucao?scenario=error-read");
  await expect(
    page.getByRole("heading", { name: "Não foi possível carregar" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(
    page.getByRole("heading", { name: "A tua evolução" }),
  ).toBeVisible();
});

test("falhas de guardar e apagar permitem repetir sem perder o registo", async ({
  page,
}) => {
  await page.goto("/bem-estar/registar?scenario=error-save");
  await page.getByRole("radio", { name: "Bem", exact: true }).check();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("radio", { name: "Moderado", exact: true }).check();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page
    .getByLabel("Se quiseres, acrescenta uma nota")
    .fill("Preservar nota");
  await page
    .getByRole("button", { name: "Guardar registo", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Não foi possível guardar" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Voltar ao registo" }).click();
  await expect(page.getByLabel("Se quiseres, acrescenta uma nota")).toHaveValue(
    "Preservar nota",
  );
  await page
    .getByRole("button", { name: "Guardar registo", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Registo guardado!" }),
  ).toBeVisible();
  await page.goto("/bem-estar/historico/demo-2026-10-28?scenario=error-delete");
  await page
    .getByRole("button", { name: "Apagar registo", exact: true })
    .click();
  await page.getByRole("button", { name: "Sim, apagar registo" }).click();
  await expect(
    page.getByRole("heading", { name: "Não foi possível apagar" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(
    page.getByRole("heading", { name: "Registo apagado", exact: true }),
  ).toBeVisible();
});

test("layout e assets nos dois temas em mobile e desktop", async ({
  page,
}, testInfo) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [440, 390, 320, 1440]) {
    await page.setViewportSize({ width, height: 956 });
    for (const route of [
      "bem-estar",
      "bem-estar/registar",
      "bem-estar/evolucao",
      "bem-estar/padroes",
      "bem-estar/historico",
    ]) {
      await page.goto(`/${route}`);
      await expect(page.locator("main h1").first()).toBeVisible();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          [...document.images].map((image) =>
            image.decode().catch(() => undefined),
          ),
        );
      });
      for (const theme of ["light", "dark"]) {
        await page.evaluate((value) => {
          document.documentElement.classList.toggle("dark", value === "dark");
        }, theme);
        await expect
          .poll(() =>
            page.evaluate(
              () => document.documentElement.scrollWidth <= window.innerWidth,
            ),
          )
          .toBe(true);
        expect(
          await page
            .locator("img")
            .evaluateAll((images) =>
              images.every(
                (image) =>
                  image instanceof HTMLImageElement &&
                  image.complete &&
                  image.naturalWidth > 0,
              ),
            ),
        ).toBe(true);
        await page.screenshot({
          path: testInfo.outputPath(
            `${route.replaceAll("/", "-")}-${width}-${theme}.png`,
          ),
          fullPage: true,
        });
      }
    }
  }
  expect(errors).toEqual([]);
});
