import "server-only";
export type Search = Promise<Record<string, string | string[] | undefined>>;
export async function queryParams(search: Search) {
  const p = new URLSearchParams();
  for (const [key, value] of Object.entries(await search)) {
    if (typeof value === "string") p.set(key, value);
  }
  return p;
}
