import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DataState } from "@/components/data-display/primitives";
import { getCuidador } from "@/lib/api-caregiver";
import { LOGIN_PATH } from "@/lib/auth-routes";
import { ResourceRepository } from "@/repositories/resource.repository";
import { ResourceDirectory } from "@/features/recursos/components/resource-directory";
import { paraRecursoApoio } from "@/features/recursos/server";

export const metadata = { title: "Recursos e rede de apoio" };

async function Recursos() {
  const cuidador = await getCuidador();
  if (!cuidador) redirect(LOGIN_PATH);
  const recursos = await ResourceRepository.findAll({});
  return <ResourceDirectory recursos={recursos.map(paraRecursoApoio)} />;
}

export default function Page() {
  return (
    <Suspense fallback={<DataState state="loading" />}>
      <Recursos />
    </Suspense>
  );
}
