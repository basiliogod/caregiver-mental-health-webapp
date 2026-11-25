import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DataState } from "@/components/data-display/primitives";
import { getCuidador } from "@/lib/api-caregiver";
import { LOGIN_PATH } from "@/lib/auth-routes";
import { MoodRepository } from "@/repositories/mood.repository";
import { Home } from "@/features/inicio/components/home";
import { mensagensInicio } from "@/features/inicio/mensagens";

export const metadata = { title: "Início" };

async function Inicio() {
  const cuidador = await getCuidador();
  if (!cuidador) redirect(LOGIN_PATH);
  const ultimoRegisto = await MoodRepository.findLatestByCuidador(cuidador.id);
  return (
    <Home
      mensagens={mensagensInicio({ nome: cuidador.username, ultimoRegisto })}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<DataState state="loading" />}>
      <Inicio />
    </Suspense>
  );
}
