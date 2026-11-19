import { test, expect } from "./fixtures";
import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
async function create(request: import("@playwright/test").APIRequestContext, extra = {}) {
  const r = await request.post("/api/humor", {
    data: {
      nivel: "BOM",
      nivelStress: 2,
      tagsContexto: ["CANSACO"],
      notasOpcionais: "Nota de teste",
      ...extra
    }
  });
  expect(r.status()).toBe(201);
  return (await r.json()).registo;
}
test("autenticação real, contrato e erros", async ({
  account,
  page,
  playwright,
  app
}) => {
  expect(account.id).toBeTruthy();
  const anon = await playwright.request.newContext({
    baseURL: app.url
  });
  expect((await anon.get("/api/humor")).status()).toBe(401);
  await anon.dispose();
  expect((await page.request.get("/api/humor/catalogo")).status()).toBe(200);
  for (const body of ["{", "null", JSON.stringify({
    nivel: "BOM",
    nivelStress: true,
    tagsContexto: []
  }), JSON.stringify({
    nivel: "BOM",
    nivelStress: [2],
    tagsContexto: []
  }), JSON.stringify({
    nivel: "BOM",
    nivelStress: 2,
    tagsContexto: [],
    dataHora: null
  })]) {
    const r = await page.request.post("/api/humor", {
      data: body,
      headers: {
        "Content-Type": "application/json"
      }
    });
    expect(r.status()).toBe(400);
    expect((await r.json()).code).toBe("invalid");
  }
  expect((await page.request.get("/api/humor/evolucao?periodo=invalid")).status()).toBe(400);
  expect((await page.request.get("/api/humor?from=2026-02-30&to=2026-03-01")).status()).toBe(400);
  const created = await create(page.request);
  expect(created.cuidadorId).toBe(account.id);
  const evolution = await (await page.request.get("/api/humor/evolucao?periodo=week")).json();
  expect(evolution.totalRegistos).toBe(1);
  expect(evolution.padroesPorDiaSemana).toHaveLength(7);
});
test("estados vazio e um registo usam dados do servidor", async ({
  account,
  page
}) => {
  expect(account.id).toBeTruthy();
  await page.goto("/bem-estar/evolucao");
  await expect(page.getByRole("heading", {
    name: "A evolução começa aqui"
  })).toBeVisible();
  await create(page.request);
  await page.reload();
  await expect(page.getByRole("heading", {
    name: "Já tens um registo"
  })).toBeVisible();
  const empty = await (await page.request.get("/api/humor/evolucao?periodo=custom&from=2000-01-01&to=2000-01-02")).json();
  expect(empty).toMatchObject({
    periodo: "custom",
    totalRegistos: 0,
    humorMedio: null
  });
  expect(empty.dataInicio).toBeTruthy();
});
test("isolamento de registos e preferências entre contas e papel", async ({
  account,
  page,
  app,
  playwright
}) => {
  const created = await create(page.request);
  const other = randomUUID();
  await app.sql.query('INSERT INTO utilizadores (id,email,"passwordHash",role,username) SELECT $1,$2,"passwordHash",\'CUIDADOR\',$1 FROM utilizadores WHERE id=$3', [other, `${other}@example.test`, account.id]);
  const otherContext = await playwright.request.newContext({
    baseURL: app.url
  });
  await otherContext.post("/api/auth/login", {
    data: {
      email: `${other}@example.test`,
      password: app.password
    }
  });
  expect((await otherContext.get(`/api/humor/${created.id}`)).status()).toBe(403);
  expect((await otherContext.delete(`/api/humor/${created.id}`)).status()).toBe(403);
  expect((await (await otherContext.get("/api/humor")).json()).registos).toHaveLength(0);
  await page.request.put("/api/humor/preferencias", {
    data: {
      periodos: ["fortnight", "two-months", "half-year"]
    }
  });
  expect((await (await otherContext.get("/api/humor/preferencias")).json()).periodos).toEqual(["week", "month", "quarter"]);
  await app.sql.query('UPDATE utilizadores SET role=\'ADMINISTRADOR\' WHERE id=$1', [other]);
  expect((await otherContext.get("/api/humor")).status()).toBe(401);
  await otherContext.dispose();
});
test("registo em três passos, navegação e eliminação por Server Action", async ({
  account,
  page
}) => {
  expect(account.id).toBeTruthy();
  // Warm the empty result before creating through the form/Server Action.
  expect((await page.request.get("/bem-estar/evolucao")).status()).toBe(200);
  await page.goto("/bem-estar/registar");
  await page.getByLabel("Bem", {
    exact: true
  }).check();
  await page.getByRole("button", {
    name: "Continuar",
    exact: true
  }).click();
  await page.getByRole("radio", {
    name: "Baixo",
    exact: true
  }).check();
  await page.getByRole("button", {
    name: "Continuar",
    exact: true
  }).click();
  await page.getByRole("button", { name: "Ver todos os contextos" }).click();
  await page.getByLabel("Cansaço", {
    exact: true
  }).check();
  await page.locator("#note").fill("Guardar pelo servidor");
  await page.getByRole("button", {
    name: "Guardar registo",
    exact: true
  }).click();
  await expect(page.getByRole("heading", {
    name: "Registo guardado!"
  })).toBeVisible();
  await page.getByRole("link", {
    name: "Evolução",
    exact: true
  }).click();
  await expect(page.getByRole("heading", {
    name: "Já tens um registo"
  })).toBeVisible();
  await page.getByRole("link", {
    name: "Ver registo",
    exact: true
  }).click();
  await expect(page.getByText("Guardar pelo servidor", {
    exact: true
  }).filter({
    visible: true
  })).toBeVisible();
  await page.getByRole("button", {
    name: "Apagar registo",
    exact: true
  }).click();
  await page.getByRole("button", {
    name: "Sim, apagar registo",
    exact: true
  }).click();
  await expect(page.getByRole("heading", {
    name: "Registo apagado"
  })).toBeVisible();
  await page.getByRole("link", {
    name: "Voltar ao histórico",
    exact: true
  }).click();
  await expect(page.getByRole("heading", {
    name: "Ainda não há registos"
  })).toBeVisible();
});
test("preferências persistem depois de recarregar e em nova sessão", async ({
  account,
  page,
  app,
  playwright
}) => {
  await page.goto("/bem-estar/evolucao");
  await page.getByRole("button", {
    name: "Personalizar",
    exact: true
  }).click();
  await page.getByRole("combobox", { name: "Período 1",
    exact: true
  }).selectOption("fortnight");
  await page.getByRole("button", {
    name: "Guardar",
    exact: true
  }).click();
  await expect(page.getByRole("link", {
    name: "2 semanas",
    exact: true
  })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", {
    name: "2 semanas",
    exact: true
  })).toBeVisible();
  const other = await playwright.request.newContext({
    baseURL: app.url
  });
  await other.post("/api/auth/login", {
    data: {
      email: account.email,
      password: app.password
    }
  });
  expect((await (await other.get("/api/humor/preferencias")).json()).periodos).toEqual(["fortnight", "month", "quarter"]);
  await other.dispose();
});
test("histórico pesquisa notas e contextos, mês partilhado e padrões", async ({
  account,
  page
}) => {
  expect(account.id).toBeTruthy();
  await create(page.request, {
    dataHora: "2026-10-26T12:00:00Z",
    notasOpcionais: "Uma palavra única: recuperação"
  });
  await create(page.request, {
    dataHora: "2026-10-27T12:00:00Z",
    nivel: "MUITO_BAIXO",
    nivelStress: 5
  });
  await page.goto("/bem-estar/historico?period=month&anchor=2026-10-01");
  await expect(page.getByRole("link", {
    name: /Ver registo de/
  })).toHaveCount(2);
  await page.getByRole("textbox", {
    name: "Pesquisar por data, contexto ou nota"
  }).fill("recuperacao");
  await expect(page.getByRole("link", {
    name: /Ver registo de/
  })).toHaveCount(1);
  await page.goto("/bem-estar/historico?period=month&anchor=2026-10-01");
  await page.getByRole("link", {
    name: "Ver a minha evolução"
  }).click();
  await expect(page).toHaveURL(/anchor=2026-10-01/);
  await expect(page.locator(".chart-frame").filter({visible:true})).toBeVisible();
  await page.getByRole("link", {
    name: "Ver padrões",
    exact: true
  }).click();
  await expect(page.getByRole("heading", {
    name: "Padrões por dia da semana"
  })).toBeVisible();
});
for (const theme of ["light", "dark"]) test(`layout, acessibilidade e tooltip ${theme}`, async ({
  account,
  page
}) => {
  expect(account.id).toBeTruthy();
  await create(page.request, {
    dataHora: "2026-10-26T12:00:00Z"
  });
  await create(page.request, {
    dataHora: "2026-10-27T12:00:00Z",
    nivelStress: 5
  });
  await page.addInitScript(t => localStorage.setItem("theme", t), theme);
  for (const width of [320, 390, 440, 1440]) {
    await page.setViewportSize({
      width,
      height: 956
    });
    await page.goto("/bem-estar/evolucao?period=month&anchor=2026-10-01");
    await expect(page.locator(".chart-frame").filter({visible:true})).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({
      path: `test-results/wellbeing-${theme}-${width}.png`,
      fullPage: true
    });
  }
  const axe = await new AxeBuilder({
    page
  }).analyze();
  expect(axe.violations).toEqual([]);
  const dots = page.locator(".recharts-dot").filter({visible:true});
  await expect(dots.first()).toBeVisible();
  await dots.first().hover();
  await expect(page.locator(".chart-tooltip").first()).toBeVisible();
});

test("falha de rede preserva o formulário e permite repetir", async ({ account, page }) => {
  expect(account.id).toBeTruthy();
  await page.goto("/bem-estar/registar");
  await page.getByRole("radio", { name: "Bem", exact: true }).check();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("radio", { name: "Baixo", exact: true }).check();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.locator("#note").fill("Preservar esta nota");
  let failed = false;
  await page.route("**/bem-estar/registar", async route => {
    if (route.request().method() === "POST" && !failed) { failed = true; await route.abort(); }
    else await route.continue();
  });
  await page.getByRole("button", { name: "Guardar registo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Não foi possível guardar" })).toBeVisible();
  await page.getByRole("button", { name: "Voltar ao registo", exact: true }).click();
  await expect(page.locator("#note")).toHaveValue("Preservar esta nota");
  await page.getByRole("button", { name: "Guardar registo", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Registo guardado!" })).toBeVisible();
  expect((await (await page.request.get("/api/humor")).json()).registos).toHaveLength(1);
});
test("tooltip por toque e detalhe diário preservam os registos", async ({ account, page, browser, app }) => {
  expect(account.id).toBeTruthy();
  await create(page.request, { dataHora: "2026-10-26T12:00:00Z", notasOpcionais: "Nota no tooltip" });
  await create(page.request, { dataHora: "2026-10-26T15:00:00Z", nivelStress: 5 });
  const mobile = await browser.newContext({ baseURL: app.url, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, storageState: await page.context().storageState() });
  try {
    const touch = await mobile.newPage();
    await touch.goto("/bem-estar/evolucao?period=month&anchor=2026-10-01");
    const dot = touch.locator(".recharts-dot").filter({ visible: true }).first();
    await expect(dot).toBeVisible();
    const box = await dot.boundingBox();
    await touch.touchscreen.tap(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await expect(touch.locator(".chart-tooltip").filter({ visible: true })).toBeVisible();
    await expect(touch.getByText("Nota no tooltip", { exact: true }).filter({ visible: true })).toBeVisible();
    await touch.getByRole("button", { name: "Fechar detalhe do ponto" }).click();
    await touch.goto("/bem-estar/evolucao/dia/2026-10-26");
    await expect(touch.getByRole("heading", { name: "Comparação com a semana" })).toBeVisible();
    await expect(touch.getByRole("link", { name: /Ver registo de/ })).toHaveCount(2);
  } finally { await mobile.close(); }
});
