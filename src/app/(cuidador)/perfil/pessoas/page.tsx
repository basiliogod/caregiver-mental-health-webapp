import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DataState } from "@/components/data-display/primitives";
import { getCuidador } from "@/lib/api-caregiver";
import { LOGIN_PATH } from "@/lib/auth-routes";
import { PessoaCuidadaRepository } from "@/repositories/dependent.repository";
import { DependentList } from "@/features/perfil/components/dependent-list";
import { paraPessoaCuidada } from "@/features/perfil/server";

export const metadata = { title: "Pessoa cuidada" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Pessoas({ searchParams }: { searchParams: SearchParams }) {
  const cuidador = await getCuidador();
  if (!cuidador) redirect(LOGIN_PATH);
  const [pessoas, { aviso }] = await Promise.all([
    PessoaCuidadaRepository.findAllByCuidador(cuidador.id),
    searchParams,
  ]);
  return (
    <DependentList
      pessoas={pessoas.map(paraPessoaCuidada)}
      removida={aviso === "removida"}
    />
  );
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<DataState state="loading" />}>
      <Pessoas searchParams={searchParams} />
    </Suspense>
  );
}
