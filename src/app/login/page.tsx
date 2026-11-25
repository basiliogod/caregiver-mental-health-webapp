import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { destinationFor } from "@/lib/auth-routes";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Iniciar sessão" };

type SearchParams = Promise<{
  next?: string | string[];
  conta?: string | string[];
}>;

// Quem já tem sessão segue para a sua área; a sessão é lida a cada pedido,
// por isso fica atrás de um limite de Suspense.
async function LoginGate({ searchParams }: { searchParams: SearchParams }) {
  const { next, conta } = await searchParams;
  const target = typeof next === "string" ? next : undefined;
  const session = await getCurrentSession();
  if (session) redirect(destinationFor(session.role, target));
  return <LoginForm next={target} contaEliminada={conta === "eliminada"} />;
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<LoginForm />}>
      <LoginGate searchParams={searchParams} />
    </Suspense>
  );
}
