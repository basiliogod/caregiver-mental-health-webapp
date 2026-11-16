import type { Mensagem } from "../../src/generated/prisma/client";
import { Factory } from "./factory";
import { exigirRole, type FactoryContext } from "./context";
import { ConversaFactory } from "./conversa.factory";
import { RecursoApoioFactory } from "./recurso-apoio.factory";

/** Cria mensagens em português e mantém a sinalização de crise coerente com o diálogo. */
export class MensagemFactory extends Factory<Mensagem> {
  private encaminhar = false;
  /**
   * Prepara uma mensagem que aciona encaminhamento para apoio humano.
   * @returns Uma nova configuração que associa um recurso quando o ID for omitido.
   */
  encaminhamento() {
    const copy = this.clone();
    copy.encaminhar = true;
    return copy;
  }
  protected async persist(
    overrides: Partial<Mensagem>,
    context: FactoryContext,
  ) {
    const conversaId =
      overrides.conversaId ?? (await new ConversaFactory(context).create()).id;
    const conversa = await context.db.conversa.findUniqueOrThrow({
      where: { id: conversaId },
    });
    await exigirRole(context, conversa.cuidadorId, "CUIDADOR");
    const acionaEncaminhamento =
      overrides.acionaEncaminhamento ?? this.encaminhar;
    // Um recurso associado regista um encaminhamento efetivo naquele ponto do diálogo.
    if (overrides.recursoEncaminhadoId && !acionaEncaminhamento)
      throw new Error("O recurso exige encaminhamento ativo.");
    const recursoEncaminhadoId =
      overrides.recursoEncaminhadoId === undefined && acionaEncaminhamento
        ? (
            (await context.db.recursoApoio.findFirst({
              orderBy: { id: "asc" },
            })) ?? (await new RecursoApoioFactory(context).create())
          ).id
        : (overrides.recursoEncaminhadoId ?? null);
    const remetente = overrides.remetente ?? "ASSISTENTE";
    const textos =
      remetente === "UTILIZADOR"
        ? [
            "Hoje sinto-me cansado com as tarefas de cuidado.",
            "Consegui pedir ajuda e reservar um momento para mim.",
          ]
        : [
            "Estou aqui para te ouvir. Como te tens sentido?",
            "Podemos fazer uma pausa breve e continuar ao teu ritmo.",
          ];
    const data: Mensagem = {
      id: context.faker.string.uuid(),
      conversaId,
      remetente,
      conteudo: acionaEncaminhamento
        ? "Podemos procurar apoio humano. Tens recursos de apoio disponíveis na aplicação."
        : context.faker.helpers.arrayElement(textos),
      dataHoraMensagem: new Date(conversa.dataInicio.getTime() + 60_000),
      acionaEncaminhamento,
      recursoEncaminhadoId,
      ...overrides,
    };
    if (
      !data.conteudo.trim() ||
      data.dataHoraMensagem < conversa.dataInicio ||
      data.dataHoraMensagem > context.referencia
    )
      throw new Error("Mensagem ou cronologia inválida.");
    const mensagem = await context.db.mensagem.create({ data });
    // O indicador da conversa é um resumo das mensagens e precisa de refletir a sua existência.
    const totalCrise = await context.db.mensagem.count({
      where: { conversaId, acionaEncaminhamento: true },
    });
    await context.db.conversa.update({
      where: { id: conversaId },
      data: { contemAlertaCrise: totalCrise > 0 },
    });
    return mensagem;
  }
}
