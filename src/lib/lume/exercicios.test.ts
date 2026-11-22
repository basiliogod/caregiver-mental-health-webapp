import { describe, expect, it } from "vitest";
import {
  EXERCICIOS,
  IDS_EXERCICIOS,
  duracaoEmMinutos,
  escolherExercicio,
  formatarExercicio,
  separarExercicio,
} from "./exercicios";
import { recusouExercicios } from "./fallback";
import { RITMO_4_6 } from "./ritmo";

const ok = {
  id: "alongar-ombros-pescoco",
  recusou: false,
  pausaSemResultado: false,
  riscoEfetivo: "sem_sinais" as const,
  criseAnterior: false,
  historico: [],
};

describe("tipos e estrutura", () => {
  const por = (id: string) => EXERCICIOS.find((x) => x.id === id)!;

  it("cada exercício tem a configuração do seu tipo e só dela", () => {
    for (const e of EXERCICIOS) {
      expect(["ritmo", "passos", "compromisso"]).toContain(e.tipo);
      expect(Boolean(e.ritmo)).toBe(e.tipo === "ritmo");
      expect(Boolean(e.compromisso)).toBe(e.tipo === "compromisso");
    }
  });

  it("o ritmo da respiração é o do temporizador de micropausa", () => {
    expect(por("respiracao-4-6").ritmo).toBe(RITMO_4_6);
    expect(por("respiracao-4-6").ritmo!.fases.map((f) => f.segundos)).toEqual([4, 6]);
  });

  it("o alongamento tem o aviso de dor à parte e passos cronometrados", () => {
    const e = por("alongar-ombros-pescoco");
    expect(e.passos.filter((p) => p.aviso).map((p) => p.texto)).toEqual(["Se sentires dor, para."]);
    expect(e.passos.filter((p) => !p.aviso && p.segundos).length).toBeGreaterThan(0);
  });

  it("o compromisso tem pergunta e sugestões", () => {
    const c = por("respiro-10-minutos").compromisso!;
    expect(c.pergunta).toMatch(/\?$/);
    expect(c.sugestoes.length).toBeGreaterThanOrEqual(2);
  });

  it("os segundos, quando existem, são inteiros positivos", () => {
    for (const p of EXERCICIOS.flatMap((e) => e.passos)) {
      if (p.segundos !== undefined) {
        expect(Number.isInteger(p.segundos) && p.segundos > 0).toBe(true);
      }
    }
  });
});

describe("duracaoEmMinutos", () => {
  it("lê os minutos da duração de todos os exercícios", () => {
    for (const e of EXERCICIOS) {
      const m = duracaoEmMinutos(e);
      expect(Number.isInteger(m) && m >= 1 && m <= 5).toBe(true);
    }
    expect(duracaoEmMinutos(EXERCICIOS[0])).toBe(1);
  });

  it("recorre a 2 minutos se a duração não for legível", () => {
    expect(duracaoEmMinutos({ ...EXERCICIOS[0], duracao: "um instante" })).toBe(2);
  });
});

describe("separarExercicio", () => {
  it("é o inverso de juntar a resposta ao exercício, para todos os exercícios", () => {
    for (const e of EXERCICIOS) {
      const conteudo = `Se te apetecer, aqui fica um exercício curto.\n\n${formatarExercicio(e)}`;
      expect(separarExercicio(conteudo)).toEqual({
        texto: "Se te apetecer, aqui fica um exercício curto.",
        exercicio: e,
      });
    }
  });

  it("mensagens sem exercício, ou com o texto alterado, ficam intactas", () => {
    expect(separarExercicio("Olá, como estás?")).toEqual({
      texto: "Olá, como estás?",
      exercicio: null,
    });
    const e = EXERCICIOS[0];
    const alterado = `Resposta.\n\n${formatarExercicio(e)}`.replace("Senta-te", "Senta-se");
    expect(separarExercicio(alterado)).toEqual({ texto: alterado, exercicio: null });
  });

  it("só reconhece o exercício no fim da mensagem", () => {
    const e = EXERCICIOS[0];
    const conteudo = `${formatarExercicio(e)}\n\nE depois disto, como te sentes?`;
    expect(separarExercicio(conteudo).exercicio).toBeNull();
  });
});

describe("biblioteca", () => {
  it("ids únicos, 3 a 5 passos e sem contactos nem medicação", () => {
    expect(new Set(IDS_EXERCICIOS).size).toBe(EXERCICIOS.length);
    for (const e of EXERCICIOS) {
      expect(e.passos.length).toBeGreaterThanOrEqual(3);
      expect(e.passos.length).toBeLessThanOrEqual(5);
      expect(formatarExercicio(e)).not.toMatch(/\b(808|112)\b|medica|diagn[óo]stic/i);
    }
  });

  it("os alongamentos avisam para parar se houver dor", () => {
    const e = EXERCICIOS.find((x) => x.id === "alongar-ombros-pescoco")!;
    expect(e.passos.map((p) => p.texto).join(" ")).toMatch(/dor, para/);
  });

  it("formata em texto simples, numerado", () => {
    const e = EXERCICIOS[0];
    expect(formatarExercicio(e)).toBe(
      `${e.titulo} (${e.duracao})\n1. ${e.passos[0].texto}\n2. ${e.passos[1].texto}\n3. ${e.passos[2].texto}\n4. ${e.passos[3].texto}`,
    );
  });
});

describe("escolherExercicio (guardas)", () => {
  it("aceita um id válido sem impedimentos", () => {
    expect(escolherExercicio(ok)?.id).toBe("alongar-ombros-pescoco");
  });

  it("ignora ids desconhecidos ou 'nenhum'", () => {
    expect(escolherExercicio({ ...ok, id: "inventado" })).toBeNull();
    expect(escolherExercicio({ ...ok, id: "nenhum" })).toBeNull();
    expect(escolherExercicio({ ...ok, id: undefined })).toBeNull();
  });

  it.each([
    ["recusa", { recusou: true }],
    ["micropausa sem resultado", { pausaSemResultado: true }],
    ["risco incerto", { riscoEfetivo: "incerto" as const }],
    ["crise", { riscoEfetivo: "crise" as const }],
    ["avaliação indisponível", { riscoEfetivo: "indisponivel" as const }],
    ["acompanhamento de crise", { criseAnterior: true }],
  ])("não propõe com %s", (_nome, extra) => {
    expect(escolherExercicio({ ...ok, ...extra })).toBeNull();
  });

  it("não repete um exercício já dado na conversa", () => {
    const e = EXERCICIOS.find((x) => x.id === ok.id)!;
    const historico = [
      { remetente: "ASSISTENTE", conteudo: `Experimenta isto.\n\n${formatarExercicio(e)}` },
    ];
    expect(escolherExercicio({ ...ok, historico })).toBeNull();
    // Mas outro exercício pode ser dado.
    expect(escolherExercicio({ ...ok, id: "respiracao-4-6", historico })?.id).toBe(
      "respiracao-4-6",
    );
  });

  it("só conta repetições nas mensagens do assistente", () => {
    const e = EXERCICIOS.find((x) => x.id === ok.id)!;
    const historico = [{ remetente: "UTILIZADOR", conteudo: e.titulo }];
    expect(escolherExercicio({ ...ok, historico })?.id).toBe(ok.id);
  });
});

describe("recusouExercicios (partilhada com o fallback)", () => {
  const base = { mensagem: "Estou cansado", historico: [] };

  it("deteta recusa na mensagem, no histórico e em memória", () => {
    expect(recusouExercicios({ ...base, mensagem: "Não quero exercícios" })).toBe(true);
    expect(
      recusouExercicios({
        ...base,
        historico: [{ remetente: "UTILIZADOR", conteudo: "Sem pausas, por favor" }],
      }),
    ).toBe(true);
    expect(
      recusouExercicios({
        ...base,
        memorias: [{ categoria: "RECUSA", texto: "Não gosta de exercícios de respiração" }],
      }),
    ).toBe(true);
  });

  it("não confunde mensagens normais nem memórias de outro assunto", () => {
    expect(recusouExercicios(base)).toBe(false);
    expect(
      recusouExercicios({
        ...base,
        memorias: [{ categoria: "PREFERENCIA", texto: "Prefere respostas curtas" }],
      }),
    ).toBe(false);
  });
});
