import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { DataState } from "@/components/data-display/primitives";
import { getCuidador } from "@/lib/api-caregiver";
import { LOGIN_PATH } from "@/lib/auth-routes";
import { ResourceRepository } from "@/repositories/resource.repository";
import { ResourceDetail } from "@/features/recursos/components/resource-detail";
import { paraRecursoApoio } from "@/features/recursos/server";

export const metadata = { title: "Detalhe do recurso" };

type Params = Promise<{ id: string }>;

async function DetalheRecurso({ params }: { params: Params }) {
  const [cuidador, { id }] = await Promise.all([getCuidador(), params]);
  if (!cuidador) redirect(LOGIN_PATH);
  const recurso = await ResourceRepository.findById(id);
  if (!recurso) notFound();
  return <ResourceDetail recurso={paraRecursoApoio(recurso)} />;
}

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<DataState state="loading" />}>
      <DetalheRecurso params={params} />
    </Suspense>
  );
}
