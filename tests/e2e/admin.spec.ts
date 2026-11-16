import "dotenv/config";
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { SignJWT } from "jose";

/*
 * O painel é exercitado sem base de dados: a sessão é um JWT assinado com a
 * chave de desenvolvimento e a API interna é simulada no browser.
 */
const SECRET =
  process.env.JWT_SECRET ||
  (() => { throw new Error("JWT_SECRET required"); })();
const EMAIL = "ana.cuidadora@email.com";

// Estes testes simulam a API real e exigem sessão; ficam de parte em pré-visualização.
test.skip(
  process.env.NEXT_PUBLIC_ADMIN_PREVIEW === "true",
  "modo de pré-visualização ativo",
);

interface Recurso {
  id: string;
  nome: string;
  categoria: string;
  contactoTelefonico: string;
  localizacao: string | null;
  descricao: string;
  gratuito: boolean;
}

function day(offset: number) {
  return new Date(Date.now() - offset * 86400000).toISOString();
}

function seed() {
  const recursos: Recurso[] = [
    {
      id: "r1",
      nome: "Linha de apoio psicológico",
      categoria: "APOIO_PSICOLOGICO",
      contactoTelefonico: "808 24 24 24",
      localizacao: "Nacional",
      descricao: "Todos os dias · 24h",
      gratuito: true,
    },
    {
      id: "r2",
      nome: "Associação de Cuidadores [Local]",
      categoria: "ASSOCIACAO_CUIDADORES",
      contactoTelefonico: "253 123 456",
      localizacao: "Rua do Souto, 12, Braga",
      descricao: "Seg–Sex · 9h–18h",
      gratuito: true,
    },
    {
      id: "r3",
      nome: "Apoio domiciliário [Local]",
      categoria: "SERVICO_SOCIAL",
      contactoTelefonico: "253 654 321",
      localizacao: "Av. da Liberdade, 100, Braga",
      descricao: "Seg–Sáb · 8h–20h",
      gratuito: false,
    },
  ];
  const alertas = [
    {
      id: "a1",
      estado: "PENDENTE",
      nivelRisco: "RISCO_ALTO",
      motivoAlerta:
        "Humor médio de 1.8/5 nos últimos 5 registos | Stress elevado (>= 4/5) em 3 registos consecutivos",
      pseudonimo: "Cuidador #0412",
      ultimo: day(1),
    },
    {
      id: "a2",
      estado: "PENDENTE",
      nivelRisco: "RISCO_ALTO",
      motivoAlerta:
        "Humor médio de 2.0/5 nos últimos 4 registos | Stress elevado (>= 4/5) em 2 registos consecutivos",
      pseudonimo: "Cuidador #0388",
      ultimo: day(0),
    },
    {
      id: "a3",
      estado: "PENDENTE",
      nivelRisco: "RISCO_MEDIO",
      motivoAlerta: "Stress elevado (>= 4/5) em 2 registos consecutivos",
      pseudonimo: "Cuidador #0275",
      ultimo: day(9),
    },
    {
      id: "a4",
      estado: "CONTACTADO",
      nivelRisco: "RISCO_MEDIO",
      motivoAlerta: "Humor médio de 2.0/5 nos últimos 3 registos",
      pseudonimo: "Cuidador #0301",
      ultimo: day(3),
    },
  ].map((a) => ({ ...a, notaInterna: null as string | null }));
  return { recursos, alertas, patches: [] as unknown[] };
}

async function signIn(page: Page) {
  const token = await new SignJWT({
    userId: "admin-1",
    email: "admin@exemplo.pt",
    role: "ADMINISTRADOR",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(SECRET));
  await page
    .context()
    .addCookies([
      { name: "cqc_session", value: token, url: "http://localhost:3000" },
    ]);
}

async function mockApi(page: Page) {
  const db = seed();
  const summary = (a: (typeof db.alertas)[number]) => ({
    id: a.id,
    dataDetecao: day(1),
    motivoAlerta: a.motivoAlerta,
    estado: a.estado,
    notaInterna: a.notaInterna,
    nivelRisco: a.nivelRisco,
    cuidador: {
      id: `c-${a.id}`,
      pseudonimo: a.pseudonimo,
      contactoOfuscado: "a***@email.com",
      ultimoRegistoEm: a.ultimo,
    },
  });
  await page.route("**/api/admin/cuidadores-risco**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const id = url.pathname.split("/cuidadores-risco/")[1];
    if (!id) {
      const filtro = url.searchParams.get("filtro");
      const alertas = db.alertas.filter((a) =>
        filtro === "todos"
          ? true
          : filtro === "contactados"
            ? a.estado !== "PENDENTE"
            : a.estado === "PENDENTE",
      );
      return route.fulfill({
        json: {
          totalPorContactar: db.alertas.filter((a) => a.estado === "PENDENTE")
            .length,
          totalAlertas: alertas.length,
          alertas: alertas.map(summary),
        },
      });
    }
    const alerta = db.alertas.find((a) => a.id === id);
    if (!alerta)
      return route.fulfill({
        status: 404,
        json: { error: "Alerta de risco não encontrado." },
      });
    if (request.method() === "PATCH") {
      const body = request.postDataJSON();
      db.patches.push(body);
      if (body.estado) alerta.estado = body.estado;
      alerta.notaInterna = body.notaInterna || null;
      return route.fulfill({ json: { alerta } });
    }
    const base = summary(alerta);
    return route.fulfill({
      json: {
        alerta: {
          ...base,
          motivos: alerta.motivoAlerta.split(" | "),
          cuidador: { ...base.cuidador, contactoEmail: EMAIL },
          evolucao14Dias: [4.5, 4, 4.5, 3, 3.5, 2.5, 3, 2.5, 3, 2, 2.5, 2]
            .map((humor, index) => ({
              data: day(13 - index).slice(0, 10),
              humor,
              stress: 4,
            }))
            .concat({ data: day(0).slice(0, 10), humor: 2.5, stress: 5 }),
        },
      },
    });
  });
  await page.route("**/api/recursos**", async (route) => {
    const request = route.request();
    const id = new URL(request.url()).pathname.split("/recursos/")[1];
    const method = request.method();
    if (!id && method === "GET")
      return route.fulfill({
        json: { total: db.recursos.length, recursos: db.recursos },
      });
    if (!id && method === "POST") {
      const recurso = {
        id: `r${Date.now()}`,
        gratuito: true,
        ...request.postDataJSON(),
      };
      db.recursos.push(recurso);
      return route.fulfill({ status: 201, json: { recurso } });
    }
    const index = db.recursos.findIndex((r) => r.id === id);
    if (index < 0)
      return route.fulfill({
        status: 404,
        json: { error: "Recurso não encontrado." },
      });
    if (method === "DELETE") db.recursos.splice(index, 1);
    else if (method === "PUT")
      db.recursos[index] = { ...db.recursos[index], ...request.postDataJSON() };
    return route.fulfill({ json: { recurso: db.recursos[index] ?? null } });
  });
  return db;
}

test("o painel exige sessão de administrador", async ({ page }) => {
  await page.goto("/admin/recursos");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(
    page.getByRole("heading", { name: "Área do Administrador" }),
  ).toBeVisible();
});

test("gestão do diretório de recursos", async ({ page }, info) => {
  await signIn(page);
  await mockApi(page);
  await page.goto("/admin/recursos");
  await expect(
    page.getByText("3 cuidadores em risco por contactar"),
  ).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(3);
  await page.screenshot({ path: info.outputPath("recursos.png") });

  // Pesquisa
  await page.getByRole("searchbox").fill("domicili");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("searchbox").fill("");

  // Criação com dados inválidos (estado do protótipo)
  await page.getByRole("link", { name: "+ Novo recurso" }).click();
  await page
    .getByLabel("Nome da entidade")
    .filter({ visible: true })
    .fill("Centro de Dia [Local]");
  await page
    .getByLabel("Contacto telefónico")
    .filter({ visible: true })
    .fill("91 234");
  await page
    .getByLabel("Horário")
    .filter({ visible: true })
    .fill("Seg–Sex · 9h–18h");
  await page.getByRole("button", { name: "Guardar recurso" }).click();
  await expect(
    page.getByText("Corrige os campos assinalados antes de guardar."),
  ).toBeVisible();
  await expect(page.getByText("Número de telefone inválido")).toBeVisible();
  await expect(page.getByText("Campo obrigatório")).toBeVisible();
  await expect(
    page.getByLabel("Área de intervenção").filter({ visible: true }),
  ).toBeFocused();
  await expect(
    page.getByLabel("Morada").filter({ visible: true }),
  ).toHaveAttribute("aria-invalid", "true");
  await page.screenshot({ path: info.outputPath("formulario-invalido.png") });

  // Correção e gravação
  await page
    .getByLabel("Área de intervenção")
    .filter({ visible: true })
    .selectOption({ label: "Apoio domiciliário" });
  await page
    .getByLabel("Contacto telefónico")
    .filter({ visible: true })
    .fill("912 345 678");
  await page
    .getByLabel("Morada")
    .filter({ visible: true })
    .fill("Rua Nova, 5, Braga");
  await expect(
    page.locator(".banner.error").filter({ visible: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Guardar recurso" }).click();
  await expect(page).toHaveURL(/\/admin\/recursos$/);
  await expect(page.locator(".admin-toast")).toContainText("Recurso guardado");
  await expect(
    page.getByRole("heading", { name: "Centro de Dia [Local]" }),
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath("recurso-guardado.png") });

  // Edição
  await page
    .getByRole("link", { name: "Editar Linha de apoio psicológico" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Editar recurso" }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Horário").filter({ visible: true }),
  ).toHaveValue("Todos os dias · 24h");
  await page
    .getByLabel("Nome da entidade")
    .filter({ visible: true })
    .fill("Linha SNS 24");
  await page.getByRole("button", { name: "Guardar recurso" }).click();
  await expect(
    page.getByRole("heading", { name: "Linha SNS 24" }),
  ).toBeVisible();

  // Remoção com confirmação
  await page.getByRole("button", { name: "Remover Linha SNS 24" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("Remover recurso?");
  await page.screenshot({ path: info.outputPath("remover-popup.png") });
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("listitem")).toHaveCount(4);
  await page.getByRole("button", { name: "Remover Linha SNS 24" }).click();
  await dialog.getByRole("button", { name: "Remover" }).click();
  await expect(page.locator(".admin-toast")).toContainText("Recurso removido");
  await expect(page.getByRole("heading", { name: "Linha SNS 24" })).toHaveCount(
    0,
  );

  // O formulário de criação volta vazio depois de um recurso ser guardado.
  await page.getByRole("link", { name: "+ Novo recurso" }).click();
  await expect(
    page.getByRole("textbox", { name: "Nome da entidade" }),
  ).toHaveValue("");
  await expect(
    page.getByRole("button", { name: "Guardar recurso" }),
  ).toBeEnabled();
});

test("cuidadores em risco: filtros, detalhe e contacto", async ({
  page,
  context,
}, info) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await signIn(page);
  const db = await mockApi(page);
  await page.goto("/admin/cuidadores-risco");
  const cards = page.locator("a.admin-card").filter({ visible: true });
  await expect(
    page.getByRole("button", { name: "Por contactar (3)" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText("Risco alto");
  await expect(cards.nth(2)).toContainText("Risco médio");
  await expect(cards.nth(2)).toContainText("Último registo: há 9 dias");
  await page.screenshot({ path: info.outputPath("em-risco.png") });

  await page.getByRole("button", { name: "Contactados" }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Contactado");
  await page.getByRole("button", { name: "Todos" }).click();
  await expect(cards).toHaveCount(4);
  await page.screenshot({ path: info.outputPath("em-risco-todos.png") });

  // Detalhe
  await cards.first().click();
  await expect(
    page.getByRole("heading", { name: "Cuidador #0412" }),
  ).toBeVisible();
  await expect(
    page.getByText("Risco alto · contacto recomendado"),
  ).toBeVisible();
  await expect(
    page.locator(".mood-bars li").filter({ visible: true }),
  ).toHaveCount(14);
  await expect(
    page.locator(".mood-bars li[data-empty]").filter({ visible: true }),
  ).toHaveCount(1);
  await expect(page.getByText("a***@email.com")).toBeVisible();
  expect(await page.content()).not.toContain(EMAIL);
  await page.screenshot({
    path: info.outputPath("detalhe.png"),
    fullPage: true,
  });

  await page.getByRole("button", { name: "Copiar email" }).click();
  await expect(page.locator(".admin-toast")).toContainText("Contacto copiado");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);

  await page
    .getByLabel("Nota interna (opcional)")
    .filter({ visible: true })
    .fill("Contactado por email; nova conversa na sexta.");
  await page.getByRole("button", { name: "Marcar como contactado" }).click();
  await expect(page.locator(".admin-toast").last()).toContainText(
    "Marcado como contactado",
  );
  expect(db.patches).toEqual([
    {
      estado: "CONTACTADO",
      notaInterna: "Contactado por email; nova conversa na sexta.",
    },
  ]);
  await expect(
    page.getByRole("button", { name: "Guardar nota" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Em risco \(2 por contactar\)/ }),
  ).toBeVisible();
});

test("acessibilidade do painel nos dois temas", async ({ page }) => {
  test.setTimeout(120000);
  await signIn(page);
  await mockApi(page);
  for (const theme of ["light", "dark"]) {
    await page.goto("/admin/login");
    await page.evaluate((value) => localStorage.setItem("theme", value), theme);
    for (const route of [
      "/admin/login",
      "/admin/recursos",
      "/admin/recursos/novo",
      "/admin/cuidadores-risco",
      "/admin/cuidadores-risco/a1",
    ]) {
      await page.goto(route);
      await expect(page.locator("h1").first()).toBeVisible();
      if (route.endsWith("/novo")) {
        await page.getByRole("button", { name: "Guardar recurso" }).click();
        await expect(
          page.locator(".banner.error").filter({ visible: true }),
        ).toBeVisible();
      }
      await page.evaluate(() => document.fonts.ready);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        results.violations.map((v) => ({
          route,
          theme,
          id: v.id,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
      ).toEqual([]);
    }
  }
});
