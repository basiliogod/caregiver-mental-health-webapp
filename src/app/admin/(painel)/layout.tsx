import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { LOGIN_PATH } from "@/lib/auth-routes";
import { DataState } from "@/components/data-display/primitives";
import { ADMIN_PREVIEW } from "@/features/admin/preview";
import { AdminShell } from "@/features/admin/components/admin-shell";

export const metadata: Metadata = { title: "Administração" };

// A sessão é lida a cada pedido, por isso fica atrás de um limite de Suspense.
async function AdminGate({ children }: { children: React.ReactNode }) {
  if (!ADMIN_PREVIEW) {
    const session = await getCurrentSession();
    if (session?.role !== "ADMINISTRADOR") redirect(LOGIN_PATH);
  }
  return <AdminShell>{children}</AdminShell>;
}

export default function AdminLayout({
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
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
