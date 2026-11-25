import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DataState } from "@/components/data-display/primitives";
import { getCuidador } from "@/lib/api-caregiver";
import { LOGIN_PATH } from "@/lib/auth-routes";
import { ChatRepository } from "@/repositories/chat.repository";
import { MoodRepository } from "@/repositories/mood.repository";
import { DataHistory } from "@/features/perfil/components/data-history";
import {
  rotuloData,
  tituloConversa,
  tituloRegisto,
} from "@/features/perfil/historico";

export const metadata = { title: "Histórico de dados" };

async function Historico() {
  const cuidador = await getCuidador();
  if (!cuidador) redirect(LOGIN_PATH);
  const [conversas, registos] = await Promise.all([
    ChatRepository.findHistoricoByCuidador(cuidador.id),
    MoodRepository.findHistorico({ cuidadorId: cuidador.id }),
  ]);
  const agora = new Date();
  return (
    <DataHistory
      conversas={conversas.map((c) => ({
        id: c.id,
        quando: rotuloData(c.dataInicio, agora),
        titulo: tituloConversa(c.mensagens[0]?.conteudo),
      }))}
      registos={registos.map((r) => ({
        id: r.id,
        quando: rotuloData(r.dataHora, agora),
        titulo: tituloRegisto(r),
      }))}
    />
  );
}

export default function Page() {
  return (
    <Suspense fallback={<DataState state="loading" />}>
      <Historico />
    </Suspense>
  );
}
