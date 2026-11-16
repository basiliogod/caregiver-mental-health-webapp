import {
  CategoriaRecurso,
  type RecursoApoio,
} from "../../src/generated/prisma/client";
import { Factory } from "./factory";
import { exigirRole, type FactoryContext } from "./context";
import { UtilizadorFactory } from "./utilizador.factory";

const NOMES: Record<CategoriaRecurso, string> = {
  APOIO_PSICOLOGICO: "Gabinete de apoio psicológico ao cuidador",
  ASSOCIACAO_CUIDADORES: "Associação de apoio a cuidadores informais",
  SERVICO_SOCIAL: "Gabinete de atendimento social",
  LINHA_EMERGENCIA: "Linha de apoio urgente",
};

/**
 * Cria recursos fictícios de apoio com contactos identificados como demonstração.
 * A criação em lote percorre as quatro categorias quando nenhuma for indicada.
 */
export class RecursoApoioFactory extends Factory<RecursoApoio> {
  private tipo?: CategoriaRecurso;
  private indice = 0;
  /**
   * Prepara recursos da mesma área de apoio para testar categorias ou filtros.
   * @param tipo - Categoria definida no enum Prisma.
   * @returns Uma nova configuração com a categoria selecionada.
   */
  categoria(tipo: CategoriaRecurso) {
    const copy = this.clone();
    copy.tipo = tipo;
    return copy;
  }
  protected async persist(
    overrides: Partial<RecursoApoio>,
    context: FactoryContext,
  ) {
    const adminId =
      overrides.adminId === undefined
        ? (await new UtilizadorFactory(context).admin().create()).id
        : overrides.adminId;
    if (adminId) await exigirRole(context, adminId, "ADMINISTRADOR");
    const categoria =
      overrides.categoria ??
      this.tipo ??
      Object.values(CategoriaRecurso)[this.indice++ % 4];
    const data: RecursoApoio = {
      id: context.faker.string.uuid(),
      nome: `${NOMES[categoria]} — demonstração`,
      categoria,
      contactoTelefonico: "000 000 000",
      localizacao: context.faker.location.city(),
      horario: "Dias úteis, das 09:00 às 17:00",
      descricao:
        "Recurso fictício para demonstração. Apoio e orientação para cuidadores informais.",
      gratuito: true,
      adminId,
      ...overrides,
    };
    if (
      !data.nome.trim() ||
      !data.descricao.trim() ||
      !data.contactoTelefonico.trim()
    )
      throw new Error("Recurso de apoio incompleto.");
    return context.db.recursoApoio.create({ data });
  }
}
