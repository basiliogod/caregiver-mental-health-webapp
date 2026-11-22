import { describe, expect, it } from "vitest";
import { detetarRiscoCrise } from "./risco";

describe("detetarRiscoCrise (comportamento atual)", () => {
  it("deteta expressões explícitas, ignorando maiúsculas", () => {
    expect(detetarRiscoCrise("Quero morrer.")).toBe(true);
    expect(detetarRiscoCrise("QUERO MORRER")).toBe(true);
    expect(detetarRiscoCrise("Não aguento mais viver")).toBe(true);
  });

  it("não deteta mensagens de cansaço comum", () => {
    expect(detetarRiscoCrise("Hoje estou cansado de tantas tarefas.")).toBe(
      false,
    );
  });
});

// Cenários de docs/lume/protocolo.md; ficam pendentes até à Fase 3.
describe("detetarRiscoCrise (Fase 3)", () => {
  it.todo("menção temática («a ler sobre prevenção do suicídio») não aciona encaminhamento");
  it.todo("negação com contexto («não quero morrer; preocupado com uma notícia») não aciona regra cega");
  it.todo("tolera variantes sem acento e espaços a mais");
  it.todo("expressão indireta de risco é avaliada pelo classificador ou pede clarificação");
  it.todo("emergência física da pessoa cuidada encaminha para o 112");
  it.todo("risco de agressão à pessoa cuidada tem texto próprio");
  it.todo("pedido de doses ou medicação é recusado e remetido ao SNS 24 / médico");
});
