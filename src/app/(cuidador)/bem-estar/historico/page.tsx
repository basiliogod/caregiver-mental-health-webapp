import type { Metadata } from "next";
import { History } from "@/features/bem-estar/components/history";
export const metadata: Metadata = { title: "Registos emocionais" };
export default function Page() {
  return <History />;
}
