import { getCuidador } from "@/lib/api-caregiver";
import { validarLembrete } from "@/lib/lembretes";
import { ReminderRepository } from "@/repositories/reminder.repository";

export async function GET() {
  const cuidador = await getCuidador();
  if (!cuidador)
    return Response.json(
      { error: "Acesso reservado a cuidadores autenticados." },
      { status: 401 },
    );
  return Response.json({
    lembretes: await ReminderRepository.findByCuidador(cuidador.id),
  });
}

export async function POST(request: Request) {
  const cuidador = await getCuidador();
  if (!cuidador)
    return Response.json(
      { error: "Acesso reservado a cuidadores autenticados." },
      { status: 401 },
    );
  const input: unknown = await request.json().catch(() => null);
  if (!validarLembrete(input))
    return Response.json(
      { error: "Descrição, dias ou horários inválidos." },
      { status: 400 },
    );
  return Response.json(
    { lembrete: await ReminderRepository.create(cuidador.id, input) },
    { status: 201 },
  );
}
