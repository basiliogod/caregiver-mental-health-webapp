import type { Conversa } from "../../src/generated/prisma/client";
import { Factory } from "./factory";
import { diasAntes, exigirRole, type FactoryContext } from "./context";
import { UtilizadorFactory } from "./utilizador.factory";
import { MensagemFactory } from "./mensagem.factory";
import { ExercicioAlivioFactory } from "./exercicio-alivio.factory";

/**
 * Cria sessões de diálogo com mensagens, contexto do cuidador e exercícios opcionais.
 * A criação completa é guardada na transação fornecida pela factory base.
 */
export class ConversaFactory extends Factory<Conversa> {
  private mensagens = 2;
  private exercicios = 0;
  private temCrise = false;
  private estaAtiva = true;
  /**
   * Define a dimensão do diálogo para demonstrar histórico conversacional.
   * @param n - Número inteiro de mensagens por conversa, com mínimo de uma.
   * @returns Uma nova configuração com a quantidade indicada.
   */
  comMensagens(n: number) {
    const copy = this.clone();
    copy.mensagens = n;
    return copy;
  }
  /**
   * Associa instâncias de micropausas à conversa criada.
   * @param n - Número inteiro não negativo de exercícios por conversa.
   * @returns Uma nova configuração com a quantidade indicada.
   */
  comExercicios(n: number) {
    const copy = this.clone();
    copy.exercicios = n;
    return copy;
  }
  /**
   * Prepara uma mensagem de encaminhamento na última posição do diálogo.
   * @returns Uma nova configuração cujo indicador de crise resulta dessa mensagem.
   */
  crise() {
    const copy = this.clone();
    copy.temCrise = true;
    return copy;
  }
  /**
   * Prepara uma sessão concluída para os cenários de histórico.
   * @returns Uma nova configuração com a conversa inativa.
   */
  encerrada() {
    const copy = this.clone();
    copy.estaAtiva = false;
    return copy;
  }

  protected async persist(
    overrides: Partial<Conversa>,
    context: FactoryContext,
  ) {
    if (
      !Number.isInteger(this.mensagens) ||
      this.mensagens < 1 ||
      !Number.isInteger(this.exercicios) ||
      this.exercicios < 0
    )
      throw new Error("A conversa exige pelo menos uma mensagem.");
    const cuidadorId =
      overrides.cuidadorId ??
      (await new UtilizadorFactory(context).cuidador().create()).id;
    const cuidador = await exigirRole(context, cuidadorId, "CUIDADOR");
    const pessoa = await context.db.pessoaCuidada.findFirst({
      where: { cuidadorId },
      orderBy: { id: "asc" },
    });
    const pessoaCuidadaId =
      overrides.pessoaCuidadaId === undefined
        ? (pessoa?.id ?? null)
        : overrides.pessoaCuidadaId;
    // O contexto clínico só pode vir de uma pessoa a cargo do cuidador da conversa.
    if (
      pessoaCuidadaId &&
      !(await context.db.pessoaCuidada.findFirst({
        where: { id: pessoaCuidadaId, cuidadorId },
      }))
    )
      throw new Error("A pessoa cuidada pertence a outro cuidador.");
    // O indicador resume as mensagens e deve permanecer coerente com o diálogo gerado.
    if (
      overrides.contemAlertaCrise !== undefined &&
      overrides.contemAlertaCrise !== this.temCrise
    )
      throw new Error("O indicador de crise deve corresponder às mensagens.");
    const data: Conversa = {
      id: context.faker.string.uuid(),
      dataInicio: diasAntes(
        context,
        context.faker.number.int({ min: 1, max: 90 }),
      ),
      ativa: this.estaAtiva,
      contemAlertaCrise: false,
      resumo: null,
      resumoAte: 0,
      cuidadorId,
      pessoaCuidadaId,
      ...overrides,
    };
    if (
      data.dataInicio < cuidador.criadoEm ||
      data.dataInicio.getTime() + this.mensagens * 60_000 >
        context.referencia.getTime()
    )
      throw new Error("Data da conversa incoerente.");
    const conversa = await context.db.conversa.create({ data });
    for (let i = 0; i < this.mensagens; i++) {
      let factory = new MensagemFactory(context);
      if (this.temCrise && i === this.mensagens - 1)
        factory = factory.encaminhamento();
      await factory.create({
        conversaId: conversa.id,
        remetente: i % 2 === 0 ? "ASSISTENTE" : "UTILIZADOR",
        dataHoraMensagem: new Date(conversa.dataInicio.getTime() + i * 60_000),
      });
    }
    await new ExercicioAlivioFactory(context).createMany(this.exercicios, {
      conversaId: conversa.id,
    });
    return context.db.conversa.findUniqueOrThrow({
      where: { id: conversa.id },
    });
  }
}
