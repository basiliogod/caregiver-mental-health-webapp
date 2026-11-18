import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CarerShell } from "@/components/layout/carer-shell";
import { WellbeingProvider } from "@/features/bem-estar/hooks/use-wellbeing";
import { DataState } from "@/components/data-display/primitives";
import { getCurrentSession } from "@/lib/auth";
import { LOGIN_PATH } from "@/lib/auth-routes";

// A área do cuidador exige sessão de cuidador. A sessão é lida a cada pedido,
// por isso fica atrás de um limite de Suspense. Um administrador é enviado
// para o login, que o reencaminha para o painel.
async function CarerGate({ children }: { children: React.ReactNode }) {
  const session = await getCurrentSession();
  if (session?.role !== "CUIDADOR") redirect(LOGIN_PATH);
  return (
    <CarerShell>
      <WellbeingProvider>{children}</WellbeingProvider>
    </CarerShell>
  );
}

export default function CarerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main className="app-main">
          <DataState state="loading" />
        </main>
      }
    >
      <CarerGate>{children}</CarerGate>
    </Suspense>
  );
}
