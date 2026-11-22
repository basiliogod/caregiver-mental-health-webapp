import { describe, expect, it } from "vitest";
import { gerarRespostaLocal, type EntradaFallback } from "./fallback";

const resp = (mensagem: string, extra: Partial<EntradaFallback> = {}) =>
  gerarRespostaLocal({ mensagem, historico: [], ...extra });

const SUGERE_PAUSA = /micropausa/i;

describe("gerarRespostaLocal: intenções", () => {
  it("«Hoje só queria conversar.» convida à conversa sem assumir solidão nem sugerir exercício", () => {
    const r = resp("Hoje só queria conversar.");
    expect(r).toMatch(/conversa|ouvir|contar/i);
    expect(r).not.toMatch(/sozinh|solid|companhia|apoio/i);
    expect(r).not.toMatch(SUGERE_PAUSA);
  });

  it("«Não quero exercícios, só quero desabafar.» respeita a recusa", () => {
    const r = resp("Não quero exercícios, só quero desabafar.");
    expect(r).toMatch(/sem exercícios|nenhum exercício|exercícios de lado/i);
    expect(r).not.toMatch(SUGERE_PAUSA);
  });

  it("a recusa mantém-se nas mensagens seguintes da conversa", () => {
    const historico = [
      { remetente: "UTILIZADOR", conteudo: "Não quero exercícios" },
      { remetente: "ASSISTENTE", conteudo: "Está bem." },
    ];
    expect(resp("Estou cansado", { historico })).not.toMatch(SUGERE_PAUSA);
    expect(resp("Muitas tarefas hoje", { historico })).not.toMatch(SUGERE_PAUSA);
  });

  it.each([
    "O exercício fez-me sentir pior.",
    "Não ajudou nada",
    "Continua na mesma",
  ])("«%s» não insiste em exercícios", (m) => {
    const r = resp(m);
    expect(r).not.toMatch(SUGERE_PAUSA);
    expect(r).toMatch(/ouvir|pesar|desabafar|insistir/i);
  });

  it("«Aquela pausa ajudou-me.» reconhece sem forçar mais pausas", () => {
    const r = resp("Aquela pausa ajudou-me.");
    expect(r).toMatch(/contente|bom saber/i);
    expect(r).not.toMatch(/que tal.*micropausa/i);
  });

  it("não assume solidão a partir de «só» isolado", () => {
    expect(resp("Hoje só tive uma hora livre")).not.toMatch(
      /sozinh|solid|companhia|sem apoio/i,
    );
  });

  it("solidão só quando é explícita", () => {
    expect(resp("Sinto-me sozinha")).toMatch(/companhia|apoio/i);
  });

  it("«igualmente» e «pior» soltos não contam como feedback negativo", () => {
    expect(resp("Igualmente")).not.toMatch(/frustrante|não ajudou|não resultou/i);
    expect(resp("O dia foi pior que ontem")).not.toMatch(
      /frustrante|não vamos insistir|não resultou/i,
    );
  });

  it("agradecimento recebe resposta curta", () => {
    expect(resp("Obrigado.")).toMatch(/de nada|é só dizer/i);
  });

  it("sem intenção reconhecida convida a contar mais, sem sugerir exercício", () => {
    const r = resp("Hoje correu assim");
    expect(r).toMatch(/ouvir|contar|partilhar/i);
    expect(r).not.toMatch(SUGERE_PAUSA);
  });
});

describe("gerarRespostaLocal: sugestão de micropausa", () => {
  it("cansaço sem recusa nem pausa feita pode sugerir micropausa", () => {
    expect(resp("Estou muito cansado")).toMatch(SUGERE_PAUSA);
    expect(resp("Tantas tarefas hoje")).toMatch(SUGERE_PAUSA);
  });

  it("micropausa avaliada como PIOR ou IGUAL impede a sugestão, mesmo com cansaço", () => {
    for (const avaliacaoFinal of ["PIOR", "IGUAL"]) {
      const r = resp("Estou cansado", { exercicios: [{ avaliacaoFinal }] });
      expect(r).not.toMatch(SUGERE_PAUSA);
    }
  });

  it("uma recusa guardada em memória impede a sugestão", () => {
    for (const categoria of ["RECUSA", "ESTRATEGIA_NAO_UTIL"]) {
      const r = resp("Estou cansado", {
        memorias: [{ categoria, texto: 'Micropausa "Respiração": fez sentir pior' }],
      });
      expect(r).not.toMatch(SUGERE_PAUSA);
    }
  });

  it("memórias sem recusa de exercícios não impedem a sugestão", () => {
    expect(
      resp("Estou cansado", {
        memorias: [
          { categoria: "PREFERENCIA", texto: "Prefere respostas curtas" },
          { categoria: "ESTRATEGIA_UTIL", texto: 'Micropausa "Alongar": ajudou' },
        ],
      }),
    ).toMatch(SUGERE_PAUSA);
  });

  it("micropausa já feita impede nova sugestão", () => {
    const r = resp("Estou cansado", { exercicios: [{ avaliacaoFinal: "MELHOR" }] });
    expect(r).not.toMatch(SUGERE_PAUSA);
  });

  it("sem intenção, uma micropausa PIOR valida a frustração", () => {
    const r = resp("Hoje correu assim", {
      exercicios: [{ avaliacaoFinal: "PIOR" }],
    });
    expect(r).toMatch(/frustrante|insistir|resultado|tentar outra vez/i);
  });
});

describe("gerarRespostaLocal: regras gerais", () => {
  const mensagens = [
    "Hoje só queria conversar",
    "Não quero exercícios",
    "Estou cansado",
    "Muitas tarefas",
    "Sinto-me sozinho",
    "Estou triste",
    "Obrigado",
    "Hoje correu assim",
    "Não ajudou",
    "Aquela pausa ajudou-me",
  ];

  it("nunca usa certezas emocionais, contactos nem medicação", () => {
    for (const m of mensagens) {
      for (let n = 0; n < 3; n++) {
        const historico = Array.from({ length: n }, () => ({
          remetente: "ASSISTENTE",
          conteudo: "x",
        }));
        const r = resp(m, { historico });
        expect(r).not.toMatch(/compreendo perfeitamente/i);
        expect(r).not.toMatch(/\b(808|112)\b/);
        expect(r).not.toMatch(/medica|diagn[óo]stic/i);
      }
    }
  });

  it("varia a frase em respostas seguidas da mesma intenção", () => {
    const textos = [0, 1, 2].map((n) =>
      resp("Hoje só queria conversar", {
        historico: Array.from({ length: n }, () => ({
          remetente: "ASSISTENTE",
          conteudo: "x",
        })),
      }),
    );
    expect(new Set(textos).size).toBe(3);
  });

  it("o nome da pessoa cuidada só aparece na intenção de carga", () => {
    expect(resp("Muitas tarefas", { nomePessoa: "Maria Teste" })).toContain(
      "Maria Teste",
    );
    for (const m of ["Estou cansado", "Hoje só queria conversar", "Estou triste"]) {
      expect(resp(m, { nomePessoa: "Maria Teste" })).not.toContain("Maria Teste");
    }
  });
});
