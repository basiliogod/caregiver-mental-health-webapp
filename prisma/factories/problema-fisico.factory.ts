import type { ProblemaFisico } from "../../src/generated/prisma/client";
import { Factory } from "./factory";
import { exigirRole, type FactoryContext } from "./context";
import { PessoaCuidadaFactory } from "./pessoa-cuidada.factory";

/**
 * Associa uma queixa física a uma zona de uma pessoa cuidada.
 * A escolha automática utiliza as zonas ainda disponíveis para essa pessoa.
 */
export class ProblemaFisicoFactory extends Factory<ProblemaFisico> {
  protected async persist(
    overrides: Partial<ProblemaFisico>,
    context: FactoryContext,
  ) {
    const pessoaCuidadaId =
      overrides.pessoaCuidadaId ??
      (await new PessoaCuidadaFactory(context).create()).id;
    const pessoa = await context.db.pessoaCuidada.findUniqueOrThrow({
      where: { id: pessoaCuidadaId },
    });
    await exigirRole(context, pessoa.cuidadorId, "CUIDADOR");
    const usadas = await context.db.problemaFisico.findMany({
      where: { pessoaCuidadaId },
      select: { zona: true },
    });
    // Cada zona tem uma observação própria, evitando queixas duplicadas na silhueta.
    const disponiveis = [
      "Cabeça e pescoço",
      "Braços",
      "Tronco",
      "Pernas",
    ].filter((zona) => !usadas.some((p) => p.zona === zona));
    if (!overrides.zona && disponiveis.length === 0)
      throw new Error(
        "Todas as zonas disponíveis já estão associadas à pessoa.",
      );
    const data: ProblemaFisico = {
      id: context.faker.string.uuid(),
      pessoaCuidadaId,
      zona: overrides.zona ?? context.faker.helpers.arrayElement(disponiveis),
      observacao: "Desconforto ocasional ao realizar movimentos.",
      ...overrides,
    };
    if (!data.zona.trim()) throw new Error("A zona corporal é obrigatória.");
    return context.db.problemaFisico.create({ data });
  }
}
