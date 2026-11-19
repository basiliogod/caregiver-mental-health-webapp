import { api, getPreferences, readJson, savePreferences } from "@/lib/bem-estar/service";
export async function GET() {
  return api(async () => ({
    periodos: await getPreferences()
  }));
}
export async function PUT(request: Request) {
  return api(async () => {
    const body = await readJson(request);
    return {
      periodos: await savePreferences(body && typeof body === "object" ? (body as Record<string, unknown>).periodos : undefined)
    };
  });
}
