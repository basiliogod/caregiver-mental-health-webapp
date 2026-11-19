import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { DataState } from "@/components/data-display/primitives";
import { WellbeingError } from "@/lib/bem-estar/domain";
import { unstable_rethrow } from "next/navigation";
import { RetryButton } from "./retry-button";
async function BoundaryContent({
  work
}: {
  work: () => Promise<ReactNode>;
}) {
  try {
    await connection();
    return await work();
  } catch (error) {
    unstable_rethrow(error);
    if (!(error instanceof WellbeingError)) throw error;
    return <div className="page-stack">
      <DataState state="empty" title={error.status === 401 ? "Sessão necessária" : error.status === 403 || error.status === 404 ? "Registo indisponível" : "Parâmetros inválidos"} description={error.message} />
      <RetryButton />
    </div>;
  }
}
export function ServerBoundary({
  work
}: {
  work: () => Promise<ReactNode>;
}) {
  return <Suspense fallback={<DataState state="loading" />}>
    <BoundaryContent work={work} />
  </Suspense>;
}
