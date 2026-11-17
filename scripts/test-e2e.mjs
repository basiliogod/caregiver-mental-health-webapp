import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
const resolveModule = createRequire(import.meta.url);
const env = { ...process.env, CQC_E2E: "1", NODE_ENV: "production" };
for (const args of [
  [resolveModule.resolve("next/dist/bin/next"), "build"],
  [resolveModule.resolve("@playwright/test/cli"), "test", ...process.argv.slice(2)],
]) {
  const result = spawnSync(process.execPath, args, { env, stdio: "inherit", windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
