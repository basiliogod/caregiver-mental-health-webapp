import { atomic, type FactoryContext } from "./context";

/**
 * Disponibiliza criação tipada e atómica para as factories de cada modelo.
 * Os valores por defeito e as regras do domínio são definidos nas subclasses.
 * @typeParam Model - Tipo do registo gerado pelo Prisma.
 */
export abstract class Factory<Model> {
  /**
   * Associa a factory ao gerador de dados e à ligação partilhados.
   * @param context - Contexto criado por `criarContexto` ou recebido pelo seeder.
   */
  constructor(protected readonly context: FactoryContext) {}

  /**
   * Permite configurar estados sem alterar a configuração da instância original.
   * @returns Uma cópia que partilha o contexto e os seus recursos.
   */
  protected clone(): this {
    return Object.assign(Object.create(Object.getPrototypeOf(this)), this);
  }

  /**
   * Define os atributos, valida as relações e guarda um registo do modelo.
   * @param overrides - Atributos que substituem os valores por defeito.
   * @param context - Contexto com a transação já preparada por `create` ou `createMany`.
   * @returns O registo persistido, após criar as relações configuradas.
   */
  protected abstract persist(
    overrides: Partial<Model>,
    context: FactoryContext,
  ): Promise<Model>;

  /**
   * Cria um registo e as suas relações na mesma transação.
   * @param overrides - Atributos e IDs de relações existentes a utilizar.
   * @returns O registo criado. As falhas de validação ou persistência rejeitam a promessa.
   * @example
   * await new UtilizadorFactory(context).cuidador().create({ username: "ana" });
   */
  create(overrides: Partial<Model> = {}): Promise<Model> {
    return atomic(this.context, (context) => this.persist(overrides, context));
  }

  /**
   * Cria um conjunto de registos e relações numa única transação.
   * @param n - Quantidade inteira não negativa. Zero devolve uma lista vazia.
   * @param overrides - Atributos aplicados a todos os registos do conjunto.
   * @returns Os registos criados pela chamada, pela ordem de criação.
   * @throws Se a quantidade for inválida ou a criação falhar.
   * @remarks Atributos únicos, como email ou ID, devem variar entre registos.
   */
  createMany(n: number, overrides: Partial<Model> = {}): Promise<Model[]> {
    if (!Number.isInteger(n) || n < 0)
      throw new Error("A quantidade deve ser um inteiro não negativo.");
    return atomic(this.context, async (context) => {
      const rows: Model[] = [];
      for (let i = 0; i < n; i++)
        rows.push(await this.persist(overrides, context));
      return rows;
    });
  }

  /**
   * Prepara uma criação em lote com a sintaxe de composição usada nos seeders.
   * @param n - Quantidade a passar a `createMany` quando for chamado `create`.
   * @returns Um objeto cujo `create(overrides?)` devolve a lista de registos criados.
   * @example
   * await new UtilizadorFactory(context).cuidador().count(5).create();
   */
  count(n: number) {
    return {
      create: (overrides: Partial<Model> = {}) => this.createMany(n, overrides),
    };
  }
}
