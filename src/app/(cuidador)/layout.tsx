import { Suspense } from "react";
import { CarerShell } from "@/components/layout/carer-shell";
import { DataState } from "@/components/data-display/primitives";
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
      <CarerShell>
        {children}
      </CarerShell>
    </Suspense>
  );
}
