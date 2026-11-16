import type { FactoryContext } from "../factories/context";
import { UtilizadorFactory } from "../factories/utilizador.factory";
import { RecursoApoioFactory } from "../factories/recurso-apoio.factory";
import { AlertaRiscoCuidadorFactory } from "../factories/alerta-risco-cuidador.factory";

/**
 * Compõe o conjunto de demonstração através de estados, relações e quantidades das factories.
 * Deve ser chamado pelo executor para partilhar a limpeza, a transação e as validações finais.
 * @param context - Contexto transacional preparado por `executarSeed`.
 * @returns Uma promessa concluída após criar todos os grupos e respetivos alertas.
 */
export async function seedDatabase(context: FactoryContext) {
  const admin = await new UtilizadorFactory(context)
    .admin()
    .demonstracao()
    .create();
  await new UtilizadorFactory(context).admin().create();
  await new RecursoApoioFactory(context).count(8).create({ adminId: admin.id });

  const cuidador = new UtilizadorFactory(context)
    .cuidador()
    .comPessoasCuidadas(2)
    .comRegistos(80)
    .comLembretes(3)
    .comConversas(4);
  await cuidador.demonstracao().create();
  await cuidador.count(3).create();
  const humorBaixo = await cuidador.humorBaixo().count(2).create();
  const stressElevado = await cuidador.stressElevado().count(2).create();
  const ausentes = await cuidador.ausenciaProlongada().count(2).create();
  await new UtilizadorFactory(context).cuidador().comRegistos(1).create();
  await new UtilizadorFactory(context).cuidador().create();

  for (const user of humorBaixo) {
    await new AlertaRiscoCuidadorFactory(context)
      .humorBaixo()
      .create({ cuidadorId: user.id });
  }
  for (const user of stressElevado) {
    await new AlertaRiscoCuidadorFactory(context)
      .stressElevado()
      .contactado()
      .create({ cuidadorId: user.id, adminId: admin.id });
  }
  for (const user of ausentes) {
    await new AlertaRiscoCuidadorFactory(context)
      .ausenciaProlongada()
      .resolvido()
      .create({ cuidadorId: user.id, adminId: admin.id });
  }
}
