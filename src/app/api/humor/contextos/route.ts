import { CONTEXTOS_HUMOR } from "@/lib/humor";

export function GET() {
  return Response.json({ contextos: CONTEXTOS_HUMOR });
}
