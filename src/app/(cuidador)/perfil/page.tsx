import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DataState } from "@/components/data-display/primitives";
import { getCuidador } from "@/lib/api-caregiver";
import { LOGIN_PATH } from "@/lib/auth-routes";
import { Profile } from "@/features/perfil/components/profile";

export const metadata = { title: "Perfil" };

async function Perfil() {
  const cuidador = await getCuidador();
  if (!cuidador) redirect(LOGIN_PATH);
  return <Profile nome={cuidador.username} />;
}

export default function Page() {
  return (
    <Suspense fallback={<DataState state="loading" />}>
      <Perfil />
    </Suspense>
  );
}
