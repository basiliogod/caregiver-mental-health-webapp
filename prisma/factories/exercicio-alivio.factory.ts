import {
  type ExercicioAlivio,
  type ImpactoAlivio,
} from "../../src/generated/prisma/client";
import { Factory } from "./factory";
import { exigirRole, type FactoryContext } from "./context";
import { ConversaFactory } from "./conversa.factory";

/**
 * Cria instâncias de micropausas associadas a conversas.
 * Por defeito, a avaliação é escolhida entre ausência de resposta e os três resultados possíveis.
 */
export class ExercicioAlivioFactory extends Factory<ExercicioAlivio> {
  private avaliacao: ImpactoAlivio | null | undefined;
  /**
   * Prepara uma micropausa com resposta já submetida pelo cuidador.
   * @param avaliacao - Perceção de alívio MELHOR, IGUAL ou PIOR.
   * @returns Uma nova configuração com essa avaliação final.
   */
  avaliado(avaliacao: ImpactoAlivio) {
    const copy = this.clone();
    copy.avaliacao = avaliacao;
    return copy;
  }
  /**
   * Prepara uma micropausa que ainda aguarda a avaliação do cuidador.
   * @returns Uma nova configuração com avaliação final a nulo.
   */
  pendente() {
    const copy = this.clone();
    copy.avaliacao = null;
    return copy;
  }
  protected async persist(
    overrides: Partial<ExercicioAlivio>,
    context: FactoryContext,
  ) {
    // A conversa identifica o proprietário e garante a eliminação do exercício com o seu histórico.
    const conversaId =
      overrides.conversaId ?? (await new ConversaFactory(context).create()).id;
    const conversa = await context.db.conversa.findUniqueOrThrow({
      where: { id: conversaId },
    });
    await exigirRole(context, conversa.cuidadorId, "CUIDADOR");
    const data: ExercicioAlivio = {
      id: context.faker.string.uuid(),
      conversaId,
      titulo: "Pausa de respiração guiada",
      duracaoMinutos: 2,
      instrucoes:
        "Encontra uma posição confortável. Inspira e expira devagar, ao teu ritmo. Podes parar quando quiseres.",
      avaliacaoFinal:
        this.avaliacao === undefined
          ? context.faker.helpers.arrayElement([
              null,
              "MELHOR",
              "IGUAL",
              "PIOR",
            ] as const)
          : this.avaliacao,
      ...overrides,
    };
    if (
      !data.conversaId ||
      !Number.isInteger(data.duracaoMinutos) ||
      data.duracaoMinutos < 1
    )
      throw new Error("Exercício inválido.");
    return context.db.exercicioAlivio.create({ data });
  }
}
