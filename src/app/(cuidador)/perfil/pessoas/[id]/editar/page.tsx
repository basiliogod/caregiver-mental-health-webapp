import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { DataState } from "@/components/data-display/primitives";
import { getCuidador } from "@/lib/api-caregiver";
import { LOGIN_PATH } from "@/lib/auth-routes";
import { PessoaCuidadaRepository } from "@/repositories/dependent.repository";
import { DependentWizard } from "@/features/perfil/components/dependent-wizard";
import { paraPessoaCuidada } from "@/features/perfil/server";

export const metadata = { title: "Editar pessoa cuidada" };

type Params = Promise<{ id: string }>;

async function EditarPessoa({ params }: { params: Params }) {
  const [cuidador, { id }] = await Promise.all([getCuidador(), params]);
  if (!cuidador) redirect(LOGIN_PATH);
  const pessoa = await PessoaCuidadaRepository.findById(id);
  // Uma pessoa de outro cuidador não existe para quem pede.
  if (!pessoa || pessoa.cuidadorId !== cuidador.id) notFound();
  const dados = paraPessoaCuidada(pessoa);
  return <DependentWizard key={dados.id} pessoa={dados} />;
}

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<DataState state="loading" />}>
      <EditarPessoa params={params} />
    </Suspense>
  );
}
