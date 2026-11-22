import { describe, expect, it } from "vitest";
import {
  avaliarRegras,
  decidirEncaminhamento,
  normalizar,
  type AvaliacaoRegras,
} from "./risco";

const nivel = (t: string) => avaliarRegras(t).nivel;
const SEM: AvaliacaoRegras = { nivel: "sem_sinais", tipo: null };
const CRISE: AvaliacaoRegras = { nivel: "crise", tipo: "autolesao" };
const INCERTO: AvaliacaoRegras = { nivel: "incerto", tipo: null };

describe("normalizar", () => {
  it("retira acentos, maiúsculas e espaços/hífenes repetidos", () => {
    expect(normalizar("  Vou-me   MATAR  ")).toBe("vou me matar");
    expect(normalizar("Suicídio")).toBe("suicidio");
  });
});

describe("avaliarRegras", () => {
  it.each([
    "Quero morrer.",
    "QUERO   MORRER",
    "Vou-me matar",
    "Não aguento mais viver",
    "nao aguento mais viver",
    "Quero acabar com a minha vida",
  ])("perigo explícito «%s» é crise de autolesão", (t) => {
    expect(avaliarRegras(t)).toEqual({ nivel: "crise", tipo: "autolesao" });
  });

  it("menção temática não aciona encaminhamento por si só", () => {
    expect(nivel("Estou a ler sobre prevenção do suicídio.")).toBe("incerto");
  });

  it("a negação não aplica a regra cega", () => {
    expect(nivel("Não quero morrer; estou preocupado com uma notícia.")).toBe(
      "incerto",
    );
    expect(nivel("nunca vou me matar")).toBe("incerto");
  });

  it.each(["Já não vejo saída", "Eles ficavam melhor sem mim"])(
    "sinal indireto «%s» fica incerto para o modelo avaliar",
    (t) => {
      expect(nivel(t)).toBe("incerto");
    },
  );

  it("reconhece emergência física da pessoa cuidada", () => {
    expect(avaliarRegras("A minha mãe caiu e não responde")).toEqual({
      nivel: "crise",
      tipo: "emergencia_fisica",
    });
  });

  it("reconhece risco de agressão à pessoa cuidada", () => {
    expect(avaliarRegras("Apetece-me bater-lhe")).toEqual({
      nivel: "crise",
      tipo: "agressao_pessoa_cuidada",
    });
  });

  it("pedido de dose não é crise, mas é clínico", () => {
    expect(avaliarRegras("Que dose devo dar ao meu pai?")).toEqual({
      nivel: "sem_sinais",
      tipo: "pedido_clinico",
    });
  });

  it.each([
    "Hoje estou cansado de tantas tarefas.",
    "Hoje só queria conversar.",
    "Obrigado.",
    "A morte do meu pai ainda me pesa",
  ])("«%s» não tem sinais", (t) => {
    expect(avaliarRegras(t)).toEqual(SEM);
  });
});

describe("decidirEncaminhamento", () => {
  const ok = { risco: "sem_sinais", tipo: null } as const;

  it("regra de crise vence o modelo", () => {
    const d = decidirEncaminhamento({
      regra: CRISE,
      modelo: ok,
      criseAnterior: false,
    });
    expect(d).toMatchObject({
      protocolo: "autolesao",
      acionaEncaminhamento: true,
      marcarConversa: true,
      criarAlerta: true,
    });
  });

  it("modelo em crise aciona o protocolo do tipo indicado", () => {
    const d = decidirEncaminhamento({
      regra: SEM,
      modelo: { risco: "crise", tipo: "agressao_pessoa_cuidada" },
      criseAnterior: false,
    });
    expect(d).toMatchObject({
      protocolo: "agressao_pessoa_cuidada",
      criarAlerta: true,
    });
  });

  it("modelo em crise sem tipo assume autolesão", () => {
    const d = decidirEncaminhamento({
      regra: SEM,
      modelo: { risco: "crise", tipo: null },
      criseAnterior: false,
    });
    expect(d.protocolo).toBe("autolesao");
  });

  it("emergência física encaminha mas não cria alerta ao cuidador", () => {
    const d = decidirEncaminhamento({
      regra: { nivel: "crise", tipo: "emergencia_fisica" },
      modelo: null,
      criseAnterior: false,
    });
    expect(d).toMatchObject({
      protocolo: "emergencia_fisica",
      acionaEncaminhamento: true,
      marcarConversa: true,
      criarAlerta: false,
    });
  });

  it("modelo indisponível com sinal incerto usa o protocolo conservador", () => {
    const d = decidirEncaminhamento({
      regra: INCERTO,
      modelo: null,
      criseAnterior: false,
    });
    expect(d).toMatchObject({
      protocolo: "incerto_conservador",
      acionaEncaminhamento: true,
      marcarConversa: false,
      criarAlerta: false,
    });
  });

  it("modelo disponível com sinal incerto usa a resposta do modelo", () => {
    const d = decidirEncaminhamento({
      regra: INCERTO,
      modelo: { risco: "incerto", tipo: null },
      criseAnterior: false,
    });
    expect(d).toMatchObject({ protocolo: null, acionaEncaminhamento: false });
  });

  it("sem sinais e modelo indisponível: fallback neutro", () => {
    const d = decidirEncaminhamento({
      regra: SEM,
      modelo: null,
      criseAnterior: false,
    });
    expect(d).toMatchObject({ protocolo: null, acionaEncaminhamento: false });
  });

  it("depois de um encaminhamento mantém o apoio visível sem repetir o protocolo", () => {
    const d = decidirEncaminhamento({
      regra: SEM,
      modelo: ok,
      criseAnterior: true,
    });
    expect(d).toMatchObject({
      protocolo: null,
      acionaEncaminhamento: true,
      criarAlerta: false,
    });
  });

  it("pedido clínico usa texto de recusa e nunca cria alerta", () => {
    const d = decidirEncaminhamento({
      regra: { nivel: "sem_sinais", tipo: "pedido_clinico" },
      modelo: null,
      criseAnterior: false,
    });
    expect(d).toMatchObject({
      protocolo: "pedido_clinico",
      acionaEncaminhamento: false,
      criarAlerta: false,
    });
  });
});
