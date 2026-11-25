import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { homeFor } from "@/lib/auth-routes";
import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = { title: "Criar conta" };

// Quem já tem sessão segue para a sua área; a sessão é lida a cada pedido,
// por isso fica atrás de um limite de Suspense.
async function RegistoGate() {
  const session = await getCurrentSession();
  if (session) redirect(homeFor(session.role));
  return <RegisterForm />;
}

export default function Page() {
  return (
    <Suspense fallback={<RegisterForm />}>
      <RegistoGate />
    </Suspense>
  );
}
