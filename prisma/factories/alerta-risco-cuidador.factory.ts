import {
  type AlertaRiscoCuidador,
  type EstadoAcompanhamento,
} from "../../src/generated/prisma/client";
import { pontuacaoHumor } from "../../src/lib/humor";
import { Factory } from "./factory";
import {
  diaLisboa,
  diasAntes,
  exigirRole,
  type FactoryContext,
} from "./context";
import { UtilizadorFactory } from "./utilizador.factory";
import { RegistoHumorFactory, type PadraoHumor } from "./registo-humor.factory";

/**
 * Cria alertas de demonstração sustentados pelo histórico emocional do cuidador.
 * Um cuidador sem histórico recebe registos do padrão escolhido antes da avaliação.
 */
export class AlertaRiscoCuidadorFactory extends Factory<AlertaRiscoCuidador> {
  private perfil: PadraoHumor = "humor_baixo";
  private estado: EstadoAcompanhamento = "PENDENTE";
  /**
   * Avalia a média de humor e o número de dias distintos na janela configurada.
   * @returns Uma nova configuração que exige um padrão plausível de humor baixo.
   */
  humorBaixo() {
    const copy = this.clone();
    copy.perfil = "humor_baixo";
    return copy;
  }
  /**
   * Avalia stress elevado em dias consecutivos até à data de deteção.
   * @returns Uma nova configuração que exige esse padrão no histórico.
   */
  stressElevado() {
    const copy = this.clone();
    copy.perfil = "stress_elevado";
    return copy;
  }
  /**
   * Avalia o tempo desde o último registo ou desde a criação da conta.
   * @returns Uma nova configuração que exige a ausência definida no contexto.
   */
  ausenciaProlongada() {
    const copy = this.clone();
    copy.perfil = "ausencia";
    return copy;
  }
  /**
   * Prepara um caso com contacto simulado e acompanhamento administrativo.
   * @returns Uma nova configuração com estado CONTACTADO.
   */
  contactado() {
    const copy = this.clone();
    copy.estado = "CONTACTADO";
    return copy;
  }
  /**
   * Prepara um caso concluído para demonstrar os filtros de acompanhamento.
   * @returns Uma nova configuração com estado RESOLVIDO e contacto simulado.
   */
  resolvido() {
    const copy = this.clone();
    copy.estado = "RESOLVIDO";
    return copy;
  }

  protected async persist(
    overrides: Partial<AlertaRiscoCuidador>,
    context: FactoryContext,
  ) {
    const cuidadorId =
      overrides.cuidadorId ??
      (await new UtilizadorFactory(context).cuidador().create()).id;
    const cuidador = await exigirRole(context, cuidadorId, "CUIDADOR");
    const estado = overrides.estado ?? this.estado;
    const adminId =
      overrides.adminId === undefined && estado !== "PENDENTE"
        ? (await new UtilizadorFactory(context).admin().create()).id
        : (overrides.adminId ?? null);
    if (adminId) await exigirRole(context, adminId, "ADMINISTRADOR");
    const deteccao = overrides.dataDetecao ?? context.referencia;
    if (deteccao < cuidador.criadoEm || deteccao > context.referencia)
      throw new Error("Data de deteção incoerente.");
    let registos = await context.db.registoHumor.findMany({
      where: { cuidadorId, dataHora: { lte: deteccao } },
      orderBy: { dataHora: "desc" },
    });
    if (registos.length === 0) {
      await new RegistoHumorFactory(context)
        .padrao(this.perfil)
        .createMany(30, { cuidadorId });
      registos = await context.db.registoHumor.findMany({
        where: { cuidadorId, dataHora: { lte: deteccao } },
        orderBy: { dataHora: "desc" },
      });
    }
    const inicio = new Date(deteccao);
    inicio.setUTCDate(inicio.getUTCDate() - context.risco.janelaDias + 1);
    const recentes = registos.filter(
      (r) => diaLisboa(r.dataHora) >= diaLisboa(inicio),
    );
    let plausivel = false;
    let motivoAlerta = "";
    if (this.perfil === "humor_baixo") {
      const dias = new Set(recentes.map((r) => diaLisboa(r.dataHora)));
      const media =
        recentes.reduce((sum, r) => sum + pontuacaoHumor(r.nivel), 0) /
        recentes.length;
      plausivel =
        dias.size >= context.risco.diasConsecutivos &&
        media <= context.risco.humorMaximo;
      motivoAlerta = `Humor médio baixo durante vários dias (demonstração, limiar ${context.risco.humorMaximo}/5).`;
    } else if (this.perfil === "stress_elevado") {
      // Vários registos no mesmo dia representam um único dia no padrão de risco.
      const dias = new Map<string, number[]>();
      for (const r of recentes) {
        const key = diaLisboa(r.dataHora);
        dias.set(key, [...(dias.get(key) ?? []), r.nivelStress]);
      }
      plausivel = Array.from(
        { length: context.risco.diasConsecutivos },
        (_, i) => {
          const date = new Date(deteccao);
          date.setUTCDate(date.getUTCDate() - i);
          const valores = dias.get(diaLisboa(date)) ?? [];
          return (
            valores.length > 0 &&
            valores.reduce((a, b) => a + b, 0) / valores.length >=
              context.risco.stressMinimo
          );
        },
      ).every(Boolean);
      motivoAlerta = `Stress elevado durante ${context.risco.diasConsecutivos} dias consecutivos (demonstração).`;
    } else {
      const limite = diasAntes(
        { ...context, referencia: deteccao },
        context.risco.diasAusencia,
      );
      plausivel = (registos[0]?.dataHora ?? cuidador.criadoEm) <= limite;
      motivoAlerta = `Ausência de registos há pelo menos ${context.risco.diasAusencia} dias (demonstração).`;
    }
    // Um alerta sem evidência temporal produziria uma demonstração enganadora da triagem.
    if (!plausivel)
      throw new Error("O histórico não justifica o estado de risco pedido.");
    const contactadoEm = estado === "PENDENTE" ? null : deteccao;
    const data: AlertaRiscoCuidador = {
      id: context.faker.string.uuid(),
      cuidadorId,
      adminId,
      estado,
      dataDetecao: deteccao,
      motivoAlerta,
      notaInterna:
        estado === "PENDENTE"
          ? null
          : "Contacto de acompanhamento simulado para demonstração.",
      contactadoEm,
      ...overrides,
    };
    // O contacto acompanha uma deteção anterior e deve caber na cronologia da demonstração.
    if (
      data.contactadoEm &&
      (data.contactadoEm < data.dataDetecao ||
        data.contactadoEm > context.referencia)
    )
      throw new Error("Data de contacto incoerente.");
    return context.db.alertaRiscoCuidador.create({ data });
  }
}
