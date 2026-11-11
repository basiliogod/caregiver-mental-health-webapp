import type { Metadata } from "next";
import { RegistrationFlow } from "@/features/bem-estar/components/registration-flow";
export const metadata: Metadata = { title: "Registar como me sinto" };
export default function Page() {
  return <RegistrationFlow />;
}
