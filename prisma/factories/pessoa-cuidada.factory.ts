import { type PessoaCuidada } from "../../src/generated/prisma/client";
import { Factory } from "./factory";
import { exigirRole, type FactoryContext } from "./context";
import { UtilizadorFactory } from "./utilizador.factory";
import { ProblemaFisicoFactory } from "./problema-fisico.factory";

/** Cria perfis de pessoas cuidadas com dados biográficos e condições de saúde sintéticas. */
export class PessoaCuidadaFactory extends Factory<PessoaCuidada> {
  private problemas = 0;
  /**
   * Acrescenta zonas corporais distintas com uma observação por zona.
   * @param n - Quantidade por pessoa. O catálogo automático disponibiliza quatro zonas.
   * @returns Uma nova configuração com a relação preparada.
   * @example
   * await new PessoaCuidadaFactory(context).comProblemasFisicos(2).create({ cuidadorId });
   */
  comProblemasFisicos(n: number) {
    const copy = this.clone();
    copy.problemas = n;
    return copy;
  }

  protected async persist(
    overrides: Partial<PessoaCuidada>,
    context: FactoryContext,
  ) {
    const cuidadorId =
      overrides.cuidadorId ??
      (await new UtilizadorFactory(context).cuidador().create()).id;
    await exigirRole(context, cuidadorId, "CUIDADOR");
    const data: PessoaCuidada = {
      id: context.faker.string.uuid(),
      nome: context.faker.person.fullName(),
      idade: context.faker.number.int({ min: 18, max: 95 }),
      sexo: context.faker.helpers.arrayElement([
        "FEMININO",
        "MASCULINO",
        "OUTRO",
      ]),
      doencas: context.faker.helpers.arrayElements(
        [
          "Diabetes tipo 2",
          "Hipertensão arterial",
          "Doença de Alzheimer",
          "Artrose",
        ],
        { min: 0, max: 2 },
      ),
      observacoesFisicas:
        "Necessita de apoio em algumas atividades do dia a dia.",
      cuidadorId,
      ...overrides,
    };
    if (!Number.isInteger(data.idade) || data.idade < 0 || data.idade > 130)
      throw new Error("Idade inválida.");
    const pessoa = await context.db.pessoaCuidada.create({ data });
    await new ProblemaFisicoFactory(context).createMany(this.problemas, {
      pessoaCuidadaId: pessoa.id,
    });
    return pessoa;
  }
}
