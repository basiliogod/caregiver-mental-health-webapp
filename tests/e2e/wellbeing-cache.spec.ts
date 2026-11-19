import type { APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { test, expect, type App, type QueryMetrics } from "./fixtures";

const range = "/api/humor?from=2026-11-16&to=2026-11-22";
const zero = { preferences: 0, existence: 0, records: 0 };
function difference(app: App, before: QueryMetrics): QueryMetrics {
  const after = app.queryMetrics();
  return { preferences: after.preferences - before.preferences, existence: after.existence - before.existence, records: after.records - before.records };
}
async function create(request: APIRequestContext, extra = {}) {
  const response = await request.post("/api/humor", {
    data: { nivel: "BOM", nivelStress: 2, dataHora: "2026-11-18T12:00:00Z", ...extra },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).registo;
}
async function records(request: APIRequestContext, path = range) {
  const response = await request.get(path);
  expect(response.status()).toBe(200);
  return (await response.json()).registos as { id: string; dataHora: string; notasOpcionais: string | null }[];
}

test.describe("cache persistente de Bem-estar", () => {
  test.skip(process.env.BEM_ESTAR_CACHE_ENABLED === "false" || process.env.CQC_E2E_QUERY_METRICS !== "1");

  test("partilha intervalos, mantém filtros, desempates e exclusões", async ({ account, page, app }) => {
    expect(account.id).toBeTruthy();
    const a = await create(page.request, { nivel: "BAIXO", nivelStress: 5, tagsContexto: ["OUTRO_POSITIVO"], outroContextoPositivo: "Celebração especial", notasOpcionais: "Nota única" });
    const b = await create(page.request, { tagsContexto: ["CANSACO"] });
    const sorted = [a.id, b.id].sort();
    expect((await records(page.request)).map(r => r.id)).toEqual(sorted);
    const before = app.queryMetrics();
    expect((await records(page.request, range + "&q=celebracao&context=OUTRO_POSITIVO&mood=2&stress=5&lowMood=true&highStress=true")).map(r => r.id)).toEqual([a.id]);
    expect((await records(page.request, range + "&order=asc")).map(r => r.id)).toEqual(sorted);
    expect((await records(page.request, range.replace("/api/humor?", "/api/humor?ordem=desc&"))).map(r => r.id)).toEqual(sorted);
    const evolution = await page.request.get("/api/humor/evolucao?periodo=week&anchor=2026-11-18");
    expect(evolution.status()).toBe(200);
    expect((await evolution.json()).totalRegistos).toBe(2);
    expect(difference(app, before)).toEqual(zero);
    const beforeOther = app.queryMetrics();
    await records(page.request, "/api/humor?from=2026-11-01&to=2026-11-30");
    await expect.poll(() => difference(app, beforeOther).records).toBe(1);

    for (const path of ["/api/humor?scope=all", "/api/humor?from=2025-01-01&to=2026-11-30", `/api/humor/${a.id}`, "/api/humor/ultimo"]) {
      const start = app.queryMetrics();
      expect((await page.request.get(path)).status()).toBe(200);
      expect((await page.request.get(path)).status()).toBe(200);
      await expect.poll(() => difference(app, start).records).toBe(2);
    }
  });

  test("partilha dados entre páginas do mesmo período", async ({ account, page, app }) => {
    expect(account.id).toBeTruthy();
    await create(page.request);
    const paths = ["evolucao", "padroes", "historico"].map(path => `/bem-estar/${path}?period=week&anchor=2026-11-18`);
    for (const path of paths) {
      const before = app.queryMetrics();
      expect((await page.request.get(path)).status()).toBe(200);
      await expect.poll(() => difference(app, before)).toEqual(path === paths[0]
        ? { preferences: 1, existence: 1, records: 1 } : zero);
    }
  });

  test("invalida após criar, apagar, apagar tudo e guardar preferências pela API", async ({ account, page, app }) => {
    expect(account.id).toBeTruthy();
    expect(await records(page.request)).toHaveLength(0);
    const a = await create(page.request);
    expect((await records(page.request)).map(r => r.id)).toEqual([a.id]);
    const b = await create(page.request, { notasOpcionais: "Segundo registo" });
    expect(await records(page.request)).toHaveLength(2);
    expect((await page.request.delete(`/api/humor/${a.id}`)).status()).toBe(200);
    expect((await records(page.request)).map(r => r.id)).toEqual([b.id]);
    expect((await (await page.request.get("/api/humor/preferencias")).json()).periodos).toEqual(["week", "month", "quarter"]);
    expect((await page.request.put("/api/humor/preferencias", { data: { periodos: ["fortnight", "month", "half-year"] } })).status()).toBe(200);
    expect((await (await page.request.get("/api/humor/preferencias")).json()).periodos).toEqual(["fortnight", "month", "half-year"]);
    await page.request.get("/bem-estar/evolucao/dia/2026-11-18");
    expect((await page.request.delete("/api/humor")).status()).toBe(200);
    expect(await records(page.request)).toHaveLength(0);
    const empty = await (await page.request.get("/bem-estar/evolucao")).text();
    expect(empty).toContain("A evolução começa aqui");
    const warm = app.queryMetrics();
    expect(await records(page.request)).toHaveLength(0);
    expect(difference(app, warm)).toEqual(zero);
  });

  test("não reutiliza dados após eliminação da conta ou alteração do papel", async ({ account, page, app, playwright }) => {
    const a = await create(page.request, { notasOpcionais: "Conteúdo privado da conta eliminada" });
    await records(page.request);
    await page.request.get("/api/humor/preferencias");
    const staleSession = await playwright.request.newContext({ baseURL: app.url, storageState: await page.context().storageState() });
    try {
      await app.sql.query('UPDATE utilizadores SET role=\'ADMINISTRADOR\' WHERE id=$1', [account.id]);
      expect((await staleSession.get(range)).status()).toBe(401);
      await app.sql.query('UPDATE utilizadores SET role=\'CUIDADOR\' WHERE id=$1', [account.id]);
      expect((await records(staleSession)).map(r => r.id)).toEqual([a.id]);
      expect((await page.request.delete("/api/auth/delete-account")).status()).toBe(200);
      const before = app.queryMetrics();
      expect((await staleSession.get(range)).status()).toBe(401);
      expect((await staleSession.get("/api/humor/preferencias")).status()).toBe(401);
      expect(difference(app, before)).toEqual(zero);
    } finally { await staleSession.dispose(); }
  });

  test("logout e login de outra conta não mostram o conteúdo em cache anterior", async ({ account, page, app }) => {
    await create(page.request, { notasOpcionais: "Nota exclusiva da conta anterior" });
    await page.goto("/bem-estar/historico?period=week&anchor=2026-11-18");
    await expect(page.getByRole("link", { name: /Ver registo de/ })).toHaveCount(1);
    const other = randomUUID();
    await app.sql.query('INSERT INTO utilizadores (id,email,"passwordHash",role,username) SELECT $1,$2,"passwordHash",\'CUIDADOR\',$1 FROM utilizadores WHERE id=$3', [other, `${other}@example.test`, account.id]);
    await page.goto("/perfil");
    await page.getByRole("button", { name: "Terminar sessão", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel("Email", { exact: true }).fill(`${other}@example.test`);
    await page.getByLabel("Palavra-passe", { exact: true }).fill(app.password);
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/bem-estar$/);
    await page.goto("/bem-estar/historico?period=week&anchor=2026-11-18");
    await expect(page.getByRole("link", { name: /Ver registo de/ })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Ainda não há registos", exact: true })).toBeVisible();
    expect((await records(page.request))).toHaveLength(0);
  });

  test("usa os limites civis de Lisboa nas mudanças de hora", async ({ account, page }) => {
    expect(account.id).toBeTruthy();
    const times = ["2026-10-24T22:59:59Z", "2026-10-24T23:00:00Z", "2026-10-25T23:59:59Z", "2026-10-26T00:00:00Z"];
    const ids = [];
    for (const dataHora of times) ids.push((await create(page.request, { dataHora })).id);
    const path = "/api/humor?from=2026-10-25&to=2026-10-25&order=asc";
    for (let i = 0; i < 2; i++) expect((await records(page.request, path)).map(r => r.id)).toEqual(ids.slice(1, 3));
  });

  test("uma falha de BD não fica guardada como resultado vazio", async ({ account, page, app }) => {
    expect(account.id).toBeTruthy();
    const a = await create(page.request);
    // Only the fixture's isolated table is renamed, and always restored.
    await app.sql.query(`ALTER TABLE "${app.schema}".registos_humor RENAME TO unavailable_records`);
    try { expect((await page.request.get(range)).status()).toBe(500); }
    finally { await app.sql.query(`ALTER TABLE "${app.schema}".unavailable_records RENAME TO registos_humor`); }
    expect((await records(page.request)).map(r => r.id)).toEqual([a.id]);
  });

  test("uma leitura concorrente não repõe resultados anteriores à mutação", async ({ account, page }) => {
    expect(account.id).toBeTruthy();
    for (const day of ["2026-11-17", "2026-11-18", "2026-11-19"]) {
      const path = `/api/humor?from=${day}&to=${day}`;
      const [response, row] = await Promise.all([
        page.request.get(path), create(page.request, { dataHora: `${day}T12:00:00Z` }),
      ]);
      expect(response.status()).toBe(200);
      expect((await records(page.request, path)).map(r => r.id)).toContain(row.id);
    }
  });
});

test("expira entradas no servidor sem depender da invalidação da aplicação", async ({ account, page, app }) => {
  test.skip(process.env.CQC_E2E_CACHE_TTL_SECONDS !== "3" || process.env.BEM_ESTAR_CACHE_ENABLED === "false");
  expect(account.id).toBeTruthy();
  const row = await create(page.request, { notasOpcionais: "Valor inicial" });
  expect((await records(page.request))[0].notasOpcionais).toBe("Valor inicial");
  await app.sql.query('UPDATE registos_humor SET "notasOpcionais"=$1 WHERE id=$2', ["Valor alterado fora da aplicação", row.id]);
  expect((await records(page.request))[0].notasOpcionais).toBe("Valor inicial");
  await new Promise(resolve => setTimeout(resolve, 4100));
  expect((await records(page.request))[0].notasOpcionais).toBe("Valor alterado fora da aplicação");
});
