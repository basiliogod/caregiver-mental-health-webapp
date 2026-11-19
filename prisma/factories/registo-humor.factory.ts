import {
  type RegistoHumor,
  NivelHumor,
  ContextoHumor,
} from "../../src/generated/prisma/client";
import { NIVEIS_HUMOR } from "../../src/lib/humor";
import { Factory } from "./factory";
import { diasAntes, exigirRole, type FactoryContext } from "./context";
import { UtilizadorFactory } from "./utilizador.factory";

/** Cenários usados para construir séries temporais equilibradas ou padrões de risco. */
export type PadraoHumor =
  "equilibrado" | "humor_baixo" | "stress_elevado" | "ausencia";

/**
 * Gera avaliações emocionais datadas para o histórico, os gráficos e os cenários de risco.
 * O perfil equilibrado usa humor de 3 a 5 e stress de 1 a 3.
 */
export class RegistoHumorFactory extends Factory<RegistoHumor> {
  private perfil: PadraoHumor = "equilibrado";
  private indice = 0;
  /**
   * Escolhe a distribuição emocional e temporal dos próximos registos.
   * @param perfil - Cenário equilibrado, de humor baixo, stress elevado ou ausência.
   * @returns Uma nova configuração com o padrão selecionado.
   */
  padrao(perfil: PadraoHumor) {
    const copy = this.clone();
    copy.perfil = perfil;
    return copy;
  }
  /**
   * Fixa o humor em MUITO_BAIXO para sustentar um cenário de risco.
   * @returns Uma nova configuração com stress aleatório entre 1 e 3.
   */
  humorBaixo() {
    return this.padrao("humor_baixo");
  }
  /**
   * Fixa o stress em 5 para sustentar um cenário de sobrecarga persistente.
   * @returns Uma nova configuração com humor aleatório entre os níveis 3 e 5.
   */
  stressElevado() {
    return this.padrao("stress_elevado");
  }
  /**
   * Recua a série temporal para além do limiar de ausência do contexto.
   * @returns Uma nova configuração com os valores emocionais do perfil equilibrado.
   */
  ausenciaProlongada() {
    return this.padrao("ausencia");
  }

  protected async persist(
    overrides: Partial<RegistoHumor>,
    context: FactoryContext,
  ) {
    const cuidadorId =
      overrides.cuidadorId ??
      (await new UtilizadorFactory(context).cuidador().create()).id;
    const cuidador = await exigirRole(context, cuidadorId, "CUIDADOR");
    const indice = this.indice++;
    const offset =
      this.perfil === "ausencia" ? context.risco.diasAusencia + 1 : 0;
    const recentes = context.risco.janelaDias;
    const horizonte = Math.max(120, offset + recentes + 30);
    // A janela recente sustenta a triagem e as datas mais antigas alimentam os gráficos.
    const dias =
      offset +
      (indice < recentes
        ? indice
        : recentes +
          (((indice - recentes) * 13) % (horizonte - offset - recentes)));
    const nivel =
      this.perfil === "humor_baixo"
        ? NivelHumor.MUITO_BAIXO
        : context.faker.helpers.arrayElement([
            NivelHumor.NEUTRO,
            NivelHumor.BOM,
            NivelHumor.MUITO_BOM,
          ]);
    const data: RegistoHumor = {
      id: context.faker.string.uuid(),
      cuidadorId,
      dataHora: diasAntes(context, dias),
      nivel,
      nivelStress:
        this.perfil === "stress_elevado"
          ? 5
          : context.faker.number.int({ min: 1, max: 3 }),
      tagsContexto:
        this.perfil === "equilibrado" ? [] : ["CANSACO", "ACUMULACAO_TAREFAS"],
      outroContextoPositivo: null,
      outroContextoNegativo: null,
      notasOpcionais: context.faker.helpers.arrayElement([
        null,
        "Consegui reservar algum tempo para descansar.",
        "Hoje precisei de ajuda com as tarefas de cuidado.",
      ]),
      ...overrides,
    };
    if (
      !data.tagsContexto.every((tag) =>
        Object.values(ContextoHumor).includes(tag),
      ) ||
      new Set(data.tagsContexto).size !== data.tagsContexto.length ||
      !NIVEIS_HUMOR.includes(data.nivel) ||
      !Number.isInteger(data.nivelStress) ||
      data.nivelStress < 1 ||
      data.nivelStress > 5
    )
      throw new Error("Nível de humor ou stress inválido.");
    // As avaliações pertencem ao período de existência da conta e à referência da execução.
    if (data.dataHora < cuidador.criadoEm || data.dataHora > context.referencia)
      throw new Error("Data de registo incoerente com a conta.");
    return context.db.registoHumor.create({ data });
  }
}
