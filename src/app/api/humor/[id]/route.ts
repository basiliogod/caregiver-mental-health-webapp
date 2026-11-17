import { api, deleteRecord, getRecord } from "@/lib/bem-estar/service";
interface Context {
  params: Promise<{
    id: string;
  }>;
}
export async function GET(_request: Request, context: Context) {
  return api(async () => {
    const registo = await getRecord((await context.params).id);
    return {
      registo,
      entry: registo
    };
  });
}
export async function DELETE(_request: Request, context: Context) {
  return api(async () => deleteRecord((await context.params).id));
}
