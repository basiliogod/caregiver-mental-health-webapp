import type { Metadata } from "next";
import { Patterns } from "@/features/bem-estar/components/patterns";
export const metadata: Metadata = { title: "Padrões do período" };
export default function Page() {
  return <Patterns />;
}
