import { test as base, expect } from "@playwright/test";
import { loadEnvConfig } from "@next/env";
import { Client } from "pg";
import { hash } from "bcryptjs";
import { randomBytes, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
loadEnvConfig(process.cwd(), true);
const resolveModule = createRequire(`${process.cwd()}/package.json`);
export type QueryMetrics = { preferences: number; existence: number; records: number };
export type App = {
  url: string;
  sql: Client;
  password: string;
  jwtSecret: string;
  schema: string;
  logs: () => string;
  queryMetrics: () => QueryMetrics;
};
export const test = base.extend<{
  account: {
    id: string;
    email: string;
  };
}, {
  app: App;
}>({
  app: [async ({ }, provide, workerInfo) => {
    if (!process.env.DATABASE_URL) throw new Error("Os testes E2E requerem uma ligação PostgreSQL de desenvolvimento.");
    const schema = `cqc_e2e_${randomUUID().replaceAll("-", "")}`;
    const sql = new Client({
      connectionString: process.env.DATABASE_URL
    });
    await sql.connect();
    // The generated identifier is constrained before it is used as an SQL identifier.
    if (!/^cqc_e2e_[a-f0-9]+$/.test(schema)) throw new Error("Schema de teste inválido.");
    const originalCounts = (await sql.query('SELECT (SELECT count(*) FROM public.utilizadores)::int AS users, (SELECT count(*) FROM public.registos_humor)::int AS entries')).rows[0];
    await sql.query(`CREATE SCHEMA "${schema}"`);
    let child: ReturnType<typeof spawn> | undefined;
    let logs = "";
    const queryMetrics: QueryMetrics = { preferences: 0, existence: 0, records: 0 };
    let metricBuffer = "";
    try {
      await sql.query(`SET search_path TO "${schema}"`);
      for (const name of (await readdir("prisma/migrations")).sort()) {
        if (!/^\d/.test(name)) continue;
        await sql.query(await readFile(`prisma/migrations/${name}/migration.sql`, "utf8"));
      }
      const url = new URL(process.env.DATABASE_URL);
      url.searchParams.set("schema", schema);
      const port = 3107 + workerInfo.workerIndex;
      const password = randomBytes(32).toString("base64url");
      const jwtSecret = randomBytes(32).toString("base64url");
      child = spawn(process.execPath, [resolveModule.resolve("next/dist/bin/next"), "start", "--port", String(port)], {
        cwd: process.cwd(),
        env: {
          ...process.env,
          DATABASE_URL: url.toString(),
          JWT_SECRET: jwtSecret,
          NODE_ENV: "production",
          CQC_E2E: "1"
        },
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"]
      });
      child.stdout?.on("data", b => {
        const chunk = b.toString();
        logs = (logs + chunk).slice(-16000);
        metricBuffer += chunk;
        const lines = metricBuffer.split("\n");
        metricBuffer = lines.pop()!;
        for (const line of lines) {
          const match = /^CQC_QUERY_METRIC (preferences|existence|records)\r?$/.exec(line);
          if (match) queryMetrics[match[1] as keyof QueryMetrics]++;
        }
      });
      child.stderr?.on("data", b => {
        logs = (logs + b.toString()).slice(-16000);
      });
      const baseURL = `http://localhost:${port}`;
      const deadline = Date.now() + 90000;
      let ready = false;
      while (Date.now() < deadline) {
        if (child.exitCode !== null) throw new Error(`Servidor de teste terminou: ${logs}`);
        try {
          const r = await fetch(baseURL + "/api/humor/catalogo");
          if (r.ok) {
            ready = true;
            break;
          }
        } catch { }
        await new Promise(r => setTimeout(r, 500));
      }
      if (!ready) throw new Error(`Servidor de teste indisponível: ${logs}`);
      await provide({
        url: baseURL,
        sql,
        password,
        jwtSecret,
        schema,
        logs: () => logs,
        queryMetrics: () => ({ ...queryMetrics }),
      });
    } finally {
      child?.kill();
      if (child && child.exitCode === null) await new Promise<void>(resolve => {
        child!.once("exit", () => resolve());
        setTimeout(resolve, 5000);
      });
      await sql.query("ROLLBACK");
    await sql.query(`SET search_path TO public`);
      await sql.query(`DROP SCHEMA "${schema}" CASCADE`);
      const finalCounts = (await sql.query('SELECT (SELECT count(*) FROM public.utilizadores)::int AS users, (SELECT count(*) FROM public.registos_humor)::int AS entries')).rows[0];
      await sql.end();
      expect(finalCounts).toEqual(originalCounts);
    }
  }, {
    scope: "worker",
    timeout: 120000
  }],
  baseURL: async ({
    app
  }, provide) => {
    await provide(app.url);
  },
  account: async ({
    app,
    page
  }, provide) => {
    const id = randomUUID(),
      email = `${id}@example.test`;
    await app.sql.query('INSERT INTO utilizadores (id,email,"passwordHash",role,username) VALUES ($1,$2,$3,\'CUIDADOR\',$1)', [id, email, await hash(app.password, 10)]);
    const response = await page.request.post("/api/auth/login", {
      data: {
        email,
        password: app.password
      }
    });
    expect(response.status()).toBe(200);
    await provide({
      id,
      email
    });
  }
});
export { expect };
test.afterEach(async ({
  app
}, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) await testInfo.attach("server.log", {
    body: app.logs(),
    contentType: "text/plain"
  });
});
