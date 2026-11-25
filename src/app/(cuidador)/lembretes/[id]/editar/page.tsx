import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { DataState } from "@/components/data-display/primitives";
import { getCuidador } from "@/lib/api-caregiver";
import { LOGIN_PATH } from "@/lib/auth-routes";
import { ReminderRepository } from "@/repositories/reminder.repository";
import { ReminderForm } from "@/features/lembretes/components/reminder-form";
import { chaveLembrete } from "@/features/lembretes/frequencia";

export const metadata = { title: "Editar lembrete" };

type Params = Promise<{ id: string }>;

async function EditarLembrete({ params }: { params: Params }) {
  const [cuidador, { id }] = await Promise.all([getCuidador(), params]);
  if (!cuidador) redirect(LOGIN_PATH);
  const lembrete = await ReminderRepository.findById(id, cuidador.id);
  if (!lembrete) notFound();
  return <ReminderForm key={chaveLembrete(lembrete)} lembrete={lembrete} />;
}

export default function Page({ params }: { params: Params }) {
  return (
    <Suspense fallback={<DataState state="loading" />}>
      <EditarLembrete params={params} />
    </Suspense>
  );
}
