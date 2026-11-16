import { type Utilizador, Role } from "../../src/generated/prisma/client";
import { Factory } from "./factory";
import { diasAntes, type FactoryContext } from "./context";
import { PessoaCuidadaFactory } from "./pessoa-cuidada.factory";
import { RegistoHumorFactory, type PadraoHumor } from "./registo-humor.factory";
import { ConversaFactory } from "./conversa.factory";
import { ConfiguracaoLembreteFactory } from "./configuracao-lembrete.factory";

/**
 * Define contas e os dados associados a cada cuidador para desenvolvimento e demonstração.
 * Os estados e relações são configurados antes de chamar os métodos de criação herdados.
 */
export class UtilizadorFactory extends Factory<Utilizador> {
  private papel: Role = Role.CUIDADOR;
  private pessoas = 0;
  private registos = 0;
  private conversas = 0;
  private lembretes = 0;
  private padrao: PadraoHumor = "equilibrado";
  private demo = false;

  /**
   * Prepara uma conta administrativa com os campos exclusivos de cuidador a nulo.
   * @returns Uma nova configuração com o papel ADMINISTRADOR.
   */
  admin() {
    const copy = this.clone();
    copy.papel = Role.ADMINISTRADOR;
    return copy;
  }
  /**
   * Prepara uma conta com pseudónimo e consentimento para os cenários de cuidado.
   * @returns Uma nova configuração com o papel CUIDADOR.
   */
  cuidador() {
    const copy = this.clone();
    copy.papel = Role.CUIDADOR;
    return copy;
  }
  /**
   * Acrescenta pessoas cuidadas, cada uma com duas zonas corporais distintas.
   * @param n - Quantidade inteira não negativa por cuidador criado.
   * @returns Uma nova configuração com esta relação preparada.
   */
  comPessoasCuidadas(n: number) {
    const copy = this.clone();
    copy.pessoas = n;
    return copy;
  }
  /**
   * Acrescenta histórico emocional segundo o estado de humor selecionado.
   * @param n - Quantidade inteira não negativa de registos por cuidador.
   * @returns Uma nova configuração com esta relação preparada.
   */
  comRegistos(n: number) {
    const copy = this.clone();
    copy.registos = n;
    return copy;
  }
  /**
   * Acrescenta conversas com quatro mensagens e um exercício por conversa.
   * A composição inclui conversas encerradas e uma conversa de crise na última posição.
   * @param n - Quantidade inteira não negativa de conversas por cuidador.
   * @returns Uma nova configuração com esta relação preparada.
   */
  comConversas(n: number) {
    const copy = this.clone();
    copy.conversas = n;
    return copy;
  }
  /**
   * Acrescenta lembretes independentes com descrição, dias e horários.
   * @param n - Quantidade inteira não negativa por cuidador.
   * @returns Uma nova configuração com esta relação preparada.
   */
  comLembretes(n: number) {
    const copy = this.clone();
    copy.lembretes = n;
    return copy;
  }
  /**
   * Seleciona humor muito baixo para os registos configurados com `comRegistos`.
   * @returns Uma nova configuração preparada para demonstrar esse padrão de risco.
   */
  humorBaixo() {
    const copy = this.clone();
    copy.padrao = "humor_baixo";
    return copy;
  }
  /**
   * Seleciona stress máximo para os registos configurados com `comRegistos`.
   * @returns Uma nova configuração preparada para demonstrar stress persistente.
   */
  stressElevado() {
    const copy = this.clone();
    copy.padrao = "stress_elevado";
    return copy;
  }
  /**
   * Recua os registos para demonstrar uma interrupção prolongada do acompanhamento.
   * @returns Uma nova configuração com o período de ausência definido no contexto.
   */
  ausenciaProlongada() {
    const copy = this.clone();
    copy.padrao = "ausencia";
    return copy;
  }
  /**
   * Usa o email conhecido de administrador ou cuidador, conforme o papel selecionado.
   * @returns Uma nova configuração destinada a uma única conta por papel.
   * @remarks Criar várias contas com este estado exige emails diferentes nos atributos fornecidos.
   */
  demonstracao() {
    const copy = this.clone();
    copy.demo = true;
    return copy;
  }

  protected async persist(
    overrides: Partial<Utilizador>,
    context: FactoryContext,
  ) {
    const role = overrides.role ?? this.papel;
    const counts = [
      this.pessoas,
      this.registos,
      this.conversas,
      this.lembretes,
    ];
    if (counts.some((n) => !Number.isInteger(n) || n < 0))
      throw new Error("Quantidade de relações inválida.");
    // Os dados de cuidado pertencem a cuidadores, mesmo partilhando a tabela de contas.
    if (role === Role.ADMINISTRADOR && counts.some((n) => n > 0))
      throw new Error("As relações de cuidador exigem role CUIDADOR.");
    const id = overrides.id ?? context.faker.string.uuid();
    const data: Utilizador = {
      id,
      email: `utilizador.${id}@example.test`,
      passwordHash: context.passwordHash,
      role,
      criadoEm: diasAntes(
        context,
        Math.max(
          180,
          context.risco.diasAusencia + context.risco.janelaDias + 60,
        ),
      ),
      username: role === Role.CUIDADOR ? `cuidador_${id.slice(0, 8)}` : null,
      consentimentoAnonimizacao: role === Role.CUIDADOR ? true : null,
      ...overrides,
    };
    if (this.demo && overrides.email === undefined)
      data.email =
        role === Role.ADMINISTRADOR
          ? "admin@cqc.example.test"
          : "cuidador@cqc.example.test";
    if (
      role === Role.CUIDADOR &&
      (!data.username || data.consentimentoAnonimizacao !== true)
    )
      throw new Error("O cuidador deve ter pseudónimo e consentimento.");
    if (
      role === Role.ADMINISTRADOR &&
      (data.username !== null || data.consentimentoAnonimizacao !== null)
    )
      throw new Error(
        "Os campos de cuidador devem ser nulos no administrador.",
      );
    if (data.criadoEm > context.referencia)
      throw new Error("Data de criação futura.");
    const user = await context.db.utilizador.create({ data });
    await new PessoaCuidadaFactory(context)
      .comProblemasFisicos(2)
      .createMany(this.pessoas, { cuidadorId: user.id });
    await new RegistoHumorFactory(context)
      .padrao(this.padrao)
      .createMany(this.registos, { cuidadorId: user.id });
    await new ConfiguracaoLembreteFactory(context).createMany(this.lembretes, {
      cuidadorId: user.id,
    });
    for (let i = 0; i < this.conversas; i++) {
      let factory = new ConversaFactory(context)
        .comMensagens(4)
        .comExercicios(1);
      if (i % 2 === 1) factory = factory.encerrada();
      if (i === this.conversas - 1) factory = factory.crise();
      await factory.create({ cuidadorId: user.id });
    }
    return user;
  }
}
