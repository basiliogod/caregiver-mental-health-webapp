import type { ConfiguracaoLembrete } from "../../src/generated/prisma/client";
import { validarLembrete } from "../../src/lib/lembretes";
import { Factory } from "./factory";
import { exigirRole, type FactoryContext } from "./context";
import { UtilizadorFactory } from "./utilizador.factory";

/** Cria lembretes independentes com descrição, dias da semana e vários horários. */
export class ConfiguracaoLembreteFactory extends Factory<ConfiguracaoLembrete> {
  private ativo = true;
  /**
   * Prepara um lembrete guardado que está temporariamente desativado.
   * @returns Uma nova configuração com `ativo` a falso.
   */
  silenciado() {
    const copy = this.clone();
    copy.ativo = false;
    return copy;
  }
  protected async persist(
    overrides: Partial<ConfiguracaoLembrete>,
    context: FactoryContext,
  ) {
    const cuidadorId =
      overrides.cuidadorId ??
      (await new UtilizadorFactory(context).cuidador().create()).id;
    await exigirRole(context, cuidadorId, "CUIDADOR");
    const data: ConfiguracaoLembrete = {
      id: context.faker.string.uuid(),
      cuidadorId,
      ativo: this.ativo,
      descricao: context.faker.helpers.arrayElement([
        "Reservar um momento para respirar",
        "Beber água e alongar",
        "Registar como me sinto",
      ]),
      frequenciaDias: context.faker.helpers.arrayElement([
        [0, 1, 2, 3, 4, 5, 6],
        [1, 2, 3, 4, 5],
        [1, 3, 5],
      ]),
      horarios: ["10:30", "16:00"],
      ...overrides,
    };
    if (!validarLembrete(data)) throw new Error("Lembrete inválido.");
    return context.db.configuracaoLembrete.create({ data });
  }
}
