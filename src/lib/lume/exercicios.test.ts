import { describe, expect, it } from "vitest";
import {
  EXERCICIOS,
  IDS_EXERCICIOS,
  escolherExercicio,
  formatarExercicio,
} from "./exercicios";
import { recusouExercicios } from "./fallback";

const ok = {
  id: "alongar-ombros-pescoco",
  recusou: false,
  pausaSemResultado: false,
  riscoEfetivo: "sem_sinais" as const,
  criseAnterior: false,
  historico: [],
};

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
    expect(e.passos.join(" ")).toMatch(/dor, para/);
  });

  it("formata em texto simples, numerado", () => {
    const e = EXERCICIOS[0];
    expect(formatarExercicio(e)).toBe(
      `${e.titulo} (${e.duracao})\n1. ${e.passos[0]}\n2. ${e.passos[1]}\n3. ${e.passos[2]}\n4. ${e.passos[3]}`,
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
