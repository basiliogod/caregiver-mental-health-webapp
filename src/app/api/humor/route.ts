import { api, createRecord, deleteAllRecords, listRecords, readJson } from "@/lib/bem-estar/service";
export async function GET(request: Request) {
  return api(() => listRecords(new URL(request.url).searchParams));
}
export async function POST(request: Request) {
  return api(async () => createRecord(await readJson(request)), 201);
}
export async function DELETE() {
  return api(deleteAllRecords);
}
