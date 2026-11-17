import { getCuidador } from "@/lib/api-caregiver";
import { validarLembrete } from "@/lib/lembretes";
import { ReminderRepository } from "@/repositories/reminder.repository";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  const cuidador = await getCuidador();
  if (!cuidador)
    return Response.json({ error: "Não autenticado." }, { status: 401 });
  const { id } = await context.params;
  const lembrete = await ReminderRepository.findById(id, cuidador.id);
  return lembrete
    ? Response.json({ lembrete })
    : Response.json({ error: "Lembrete não encontrado." }, { status: 404 });
}

export async function PUT(request: Request, context: Context) {
  const cuidador = await getCuidador();
  if (!cuidador)
    return Response.json({ error: "Não autenticado." }, { status: 401 });
  const { id } = await context.params;
  const input: unknown = await request.json().catch(() => null);
  if (!validarLembrete(input))
    return Response.json(
      { error: "Descrição, dias ou horários inválidos." },
      { status: 400 },
    );
  const lembrete = await ReminderRepository.update(id, cuidador.id, input);
  return lembrete
    ? Response.json({ lembrete })
    : Response.json({ error: "Lembrete não encontrado." }, { status: 404 });
}

export async function DELETE(_request: Request, context: Context) {
  const cuidador = await getCuidador();
  if (!cuidador)
    return Response.json({ error: "Não autenticado." }, { status: 401 });
  const { id } = await context.params;
  const result = await ReminderRepository.delete(id, cuidador.id);
  return result.count
    ? Response.json({ message: "Lembrete eliminado." })
    : Response.json({ error: "Lembrete não encontrado." }, { status: 404 });
}
