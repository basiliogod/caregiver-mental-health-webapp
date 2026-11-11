import type { Metadata } from "next";
import { Evolution } from "@/features/bem-estar/components/evolution";
export const metadata: Metadata = { title: "A tua evolução" };
export default function Page() {
  return <Evolution />;
}
