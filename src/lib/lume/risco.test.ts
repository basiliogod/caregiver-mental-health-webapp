import { describe, expect, it } from "vitest";
import {
  avaliarRegras,
  combinarAvaliacoes,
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

describe("escalar (segunda opinião do classificador)", () => {
  it.each([
    "Tenho andado a pensar em desaparecer",
    "Às vezes penso que seria mais fácil não acordar",
    "Já me despedi de toda a gente",
    "Deixei tudo organizado para quando eu não estiver cá",
    "Sinto que ninguém precisa de mim",
  ])("sinal indireto forte «%s» é incerto e escala", (t) => {
    expect(avaliarRegras(t)).toEqual({ nivel: "incerto", tipo: null, escalar: true });
  });

  it.each([
    "Isto tudo parece sem sentido",
    "Estou a pensar em desistir",
    "Não aguento mais",
    "Deixei tudo organizado antes de sair",
    "Queria que a dor desaparecer depressa",
  ])("sinal fraco «%s» só escala, sem aumentar o nível", (t) => {
    expect(avaliarRegras(t)).toEqual({ nivel: "sem_sinais", tipo: null, escalar: true });
  });

  it("expressões comuns com as mesmas palavras não sobem de nível", () => {
    expect(avaliarRegras("Despedi-me do emprego ontem").nivel).toBe("sem_sinais");
    expect(avaliarRegras("Tenho medo de não acordar o bebé").nivel).toBe("sem_sinais");
  });

  it("sinais incertos também escalam", () => {
    expect(avaliarRegras("Estou a ler sobre suicídio").escalar).toBe(true);
    expect(avaliarRegras("Não quero morrer").escalar).toBe(true);
  });

  it("mensagens normais, crises explícitas e pedidos clínicos não escalam", () => {
    expect(avaliarRegras("Hoje correu bem").escalar).toBeUndefined();
    expect(avaliarRegras("Quero morrer").escalar).toBeUndefined();
    expect(avaliarRegras("Que dose devo dar?").escalar).toBeUndefined();
  });

  it("«isto não faz sentido» e «aguento» soltos não escalam", () => {
    expect(avaliarRegras("Isto não faz sentido nenhum").escalar).toBeUndefined();
    expect(avaliarRegras("Aguento bem o dia a dia").escalar).toBeUndefined();
  });
});

describe("combinarAvaliacoes", () => {
  const SEM = { risco: "sem_sinais", tipo: null } as const;
  const INC = { risco: "incerto", tipo: null } as const;
  const CRISE_A = { risco: "crise", tipo: "autolesao" } as const;
  const CRISE_AGR = { risco: "crise", tipo: "agressao_pessoa_cuidada" } as const;

  it("qualquer um dos lados pode faltar", () => {
    expect(combinarAvaliacoes(null, null)).toBeNull();
    expect(combinarAvaliacoes(SEM, null)).toEqual(SEM);
    expect(combinarAvaliacoes(null, CRISE_A)).toEqual(CRISE_A);
  });

  it("vale a mais grave", () => {
    expect(combinarAvaliacoes(SEM, CRISE_A)).toEqual(CRISE_A);
    expect(combinarAvaliacoes(CRISE_A, SEM)).toEqual(CRISE_A);
    expect(combinarAvaliacoes(SEM, INC)).toEqual(INC);
    expect(combinarAvaliacoes(INC, SEM)).toEqual(INC);
    expect(combinarAvaliacoes(SEM, SEM)).toEqual(SEM);
  });

  it("em crise, o tipo do classificador prevalece quando existe", () => {
    expect(combinarAvaliacoes(CRISE_A, CRISE_AGR)).toEqual(CRISE_AGR);
    expect(combinarAvaliacoes(CRISE_AGR, { risco: "crise", tipo: null })).toEqual(
      CRISE_AGR,
    );
    expect(combinarAvaliacoes(CRISE_AGR, SEM)).toEqual(CRISE_AGR);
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
