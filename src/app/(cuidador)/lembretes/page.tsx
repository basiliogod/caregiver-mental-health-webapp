import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DataState } from "@/components/data-display/primitives";
import { getCuidador } from "@/lib/api-caregiver";
import { LOGIN_PATH } from "@/lib/auth-routes";
import { ReminderRepository } from "@/repositories/reminder.repository";
import { avisoDe } from "@/features/lembretes/avisos";
import { ReminderList } from "@/features/lembretes/components/reminder-list";

export const metadata = { title: "Lembretes" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Lembretes({ searchParams }: { searchParams: SearchParams }) {
  const cuidador = await getCuidador();
  if (!cuidador) redirect(LOGIN_PATH);
  const [lembretes, { aviso }] = await Promise.all([
    ReminderRepository.findByCuidador(cuidador.id),
    searchParams,
  ]);
  return <ReminderList lembretes={lembretes} aviso={avisoDe(aviso)} />;
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<DataState state="loading" />}>
      <Lembretes searchParams={searchParams} />
    </Suspense>
  );
}
