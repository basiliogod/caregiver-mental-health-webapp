import { api, latestRecord } from "@/lib/bem-estar/service";
export async function GET() {
  return api(async () => {
    const registo = await latestRecord();
    return {
      registo,
      entry: registo
    };
  });
}
