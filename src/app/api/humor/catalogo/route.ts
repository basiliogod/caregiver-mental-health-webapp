import { CATALOG } from "@/lib/bem-estar/catalog";
export function GET() {
  return Response.json(CATALOG);
}
