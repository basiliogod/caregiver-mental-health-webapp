import { test, expect, type QueryMetrics } from "./fixtures";
import { randomUUID } from "node:crypto";
import { SignJWT } from "jose";

test("mede consultas e tempos do render real do detalhe diário", async ({ account, page, app }, testInfo) => {
  test.skip(process.env.CQC_E2E_QUERY_METRICS !== "1", "Ativar contadores de consultas exclusivamente nesta execução E2E.");
  expect(account.id).toBeTruthy();
  for (const day of ["2026-11-17", "2026-11-18", "2026-11-20"]) {
    const response = await page.request.post("/api/humor", {
      data: { nivel: "BOM", nivelStress: 2, dataHora: `${day}T12:00:00Z` },
    });
    expect(response.status()).toBe(201);
  }
  const path = "/bem-estar/evolucao/dia/2026-11-18";
  const persistent = process.env.BEM_ESTAR_CACHE_ENABLED !== "false";
  const cold: QueryMetrics = { preferences: 1, existence: 1, records: 2 };
  const expected: QueryMetrics = persistent ? { preferences: 0, existence: 0, records: 0 } : cold;
  const delta = (before: QueryMetrics) => {
    const after = app.queryMetrics();
    return {
      preferences: after.preferences - before.preferences,
      existence: after.existence - before.existence,
      records: after.records - before.records,
    };
  };
  const beforeCold = app.queryMetrics();
  const warmup = await page.request.get(path);
  expect(warmup.status()).toBe(200);
  expect(await warmup.text()).toContain("Comparação com a semana");
  await expect.poll(() => delta(beforeCold)).toEqual(cold);
  const samples: { milliseconds: number; queries: QueryMetrics }[] = [];
  for (let i = 0; i < 5; i++) {
    const before = app.queryMetrics();
    const start = performance.now();
    const response = await page.request.get(path);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain("Comparação com a semana");
    const milliseconds = performance.now() - start;
    await expect.poll(() => delta(before)).toEqual(expected);
    samples.push({ milliseconds, queries: delta(before) });
  }
  const report = {
    phase: persistent ? "persistent-cache" : "request-deduplication-only",
    coldQueries: cold,
    samples,
    medianMilliseconds: samples.map(s => s.milliseconds).sort((a, b) => a - b)[2],
  };
  await testInfo.attach("request-query-measurements.json", {
    body: JSON.stringify(report, null, 2), contentType: "application/json",
  });
  console.log(`REQUEST_QUERY_MEASUREMENTS ${JSON.stringify(report)}`);
});

test("contas e mutações mantêm-se isoladas nas leituras a frio e a quente", async ({ account, page, app, playwright }) => {
  test.skip(process.env.CQC_E2E_QUERY_METRICS !== "1");
  const otherId = randomUUID();
  await app.sql.query('INSERT INTO utilizadores (id,email,"passwordHash",role,username) SELECT $1,$2,"passwordHash",\'CUIDADOR\',$1 FROM utilizadores WHERE id=$3', [otherId, `${otherId}@example.test`, account.id]);
  const other = await playwright.request.newContext({ baseURL: app.url });
  const now = Math.floor(Date.now() / 1000);
  const expiredToken = await new SignJWT({ userId: account.id, email: account.email, role: "CUIDADOR" })
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt(now - 120).setExpirationTime(now - 60)
    .sign(new TextEncoder().encode(app.jwtSecret));
  const expired = await playwright.request.newContext({ baseURL: app.url, extraHTTPHeaders: { Cookie: `cqc_session=${expiredToken}` } });
  try {
    expect((await other.post("/api/auth/login", { data: { email: `${otherId}@example.test`, password: app.password } })).status()).toBe(200);
    for (const [request, note] of [[page.request, "Registo exclusivo da primeira conta"], [other, "Registo exclusivo da segunda conta"]] as const) {
      expect((await request.post("/api/humor", {
        data: { nivel: "BOM", nivelStress: 2, dataHora: "2026-11-18T12:00:00Z", notasOpcionais: note },
      })).status()).toBe(201);
    }
    expect((await page.request.put("/api/humor/preferencias", {
      data: { periodos: ["fortnight", "two-months", "half-year"] },
    })).status()).toBe(200);
    expect((await (await page.request.get("/api/humor/preferencias")).json()).periodos).toEqual(["fortnight", "two-months", "half-year"]);
    expect((await (await other.get("/api/humor/preferencias")).json()).periodos).toEqual(["week", "month", "quarter"]);

    let readIndex = 0;
    for (const [request, included, excluded] of [
      [page.request, "Registo exclusivo da primeira conta", "Registo exclusivo da segunda conta"],
      [other, "Registo exclusivo da segunda conta", "Registo exclusivo da primeira conta"],
      [page.request, "Registo exclusivo da primeira conta", "Registo exclusivo da segunda conta"],
    ] as const) {
      const before = app.queryMetrics();
      const response = await request.get("/bem-estar/evolucao/dia/2026-11-18");
      expect(response.status()).toBe(200);
      const html = await response.text();
      expect(html).toContain(included);
      expect(html).not.toContain(excluded);
      await expect.poll(() => {
        const after = app.queryMetrics();
        return { preferences: after.preferences - before.preferences, existence: after.existence - before.existence, records: after.records - before.records };
      }).toEqual(process.env.BEM_ESTAR_CACHE_ENABLED === "false"
        ? { preferences: 1, existence: 1, records: 2 }
        : readIndex < 2 ? { preferences: 0, existence: 1, records: 2 } : { preferences: 0, existence: 0, records: 0 });
      readIndex++;
    }

    const beforeExpired = app.queryMetrics();
    expect((await expired.get("/api/humor/preferencias")).status()).toBe(401);
    const expiredResponse = await expired.get("/bem-estar/evolucao/dia/2026-11-18");
    const expiredHtml = await expiredResponse.text();
    // A streamed layout redirects in the browser, while APIRequestContext keeps
    // the original URL and receives the redirect marker in the HTML stream.
    expect(expiredHtml).toMatch(/Sessão necessária|NEXT_REDIRECT/);
    expect(expiredHtml).not.toContain("Registo exclusivo");
    expect(app.queryMetrics()).toEqual(beforeExpired);

    const ownRecord = (await (await page.request.get("/api/humor")).json()).registos[0];
    expect((await page.request.delete(`/api/humor/${ownRecord.id}`)).status()).toBe(200);
    expect(await (await page.request.get("/bem-estar/evolucao/dia/2026-11-18")).text()).toContain("Sem registos neste dia");
    expect((await other.get(`/api/humor/${(await (await other.get("/api/humor")).json()).registos[0].id}`)).status()).toBe(200);
  } finally {
    await other.dispose();
    await expired.dispose();
  }
});
