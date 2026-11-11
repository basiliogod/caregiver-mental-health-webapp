import type { Metadata } from "next";
import { Overview } from "@/features/bem-estar/components/overview";
export const metadata: Metadata = { title: "O teu bem-estar" };
export default function Page() {
  return <Overview />;
}
