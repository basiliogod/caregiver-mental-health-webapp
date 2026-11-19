import { api, evolution } from "@/lib/bem-estar/service";
export async function GET(request: Request) {
  return api(() => evolution(new URL(request.url).searchParams));
}
