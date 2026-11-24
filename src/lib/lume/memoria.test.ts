import { describe, expect, it } from "vitest";
import {
  MAX_MEMORIAS_PEDIDO,
  RETENCAO_DIAS,
  calcularExpiracao,
  memoriaDeMicropausa,
  selecionarParaContexto,
  textoParaSaudacao,
  validarPropostas,
  validarTexto,
} from "./memoria";

const MSG = "Prefiro respostas mais curtas e não gosto de exercícios de respiração.";

describe("validarPropostas", () => {
  const ok = {
    categoria: "PREFERENCIA",
    texto: "Prefere respostas mais curtas",
    citacao: "Prefiro respostas mais curtas",
  };

  it("aceita um facto com citação literal da mensagem", () => {
    expect(validarPropostas([ok], MSG)).toEqual([
      { categoria: "PREFERENCIA", texto: "Prefere respostas mais curtas" },
    ]);
  });

  it("a citação ignora maiúsculas e acentos", () => {
    const p = { ...ok, citacao: "NAO GOSTO DE EXERCICIOS" };
    expect(validarPropostas([p], MSG)).toHaveLength(1);
  });

  it("rejeita inferências: citação que não está na mensagem", () => {
    expect(
      validarPropostas([{ ...ok, citacao: "tenho muita ansiedade" }], MSG),
    ).toEqual([]);
  });

  it("rejeita citações triviais", () => {
    expect(validarPropostas([{ ...ok, citacao: "de" }], MSG)).toEqual([]);
  });

  it("rejeita categoria inválida, texto vazio ou demasiado longo", () => {
    expect(validarPropostas([{ ...ok, categoria: "OUTRA" }], MSG)).toEqual([]);
    expect(validarPropostas([{ ...ok, texto: "  " }], MSG)).toEqual([]);
    expect(validarPropostas([{ ...ok, texto: "x".repeat(201) }], MSG)).toEqual(
      [],
    );
  });

  it("rejeita termos clínicos no texto", () => {
    for (const texto of [
      "Tem depressão",
      "Toma medicação à noite",
      "O diagnóstico é Alzheimer",
    ]) {
      expect(validarPropostas([{ ...ok, texto }], MSG)).toEqual([]);
    }
  });

  it("rejeita duplicados e limita a 2 por mensagem", () => {
    const outra = {
      categoria: "RECUSA",
      texto: "Não gosta de exercícios de respiração",
      citacao: "não gosto de exercícios",
    };
    const terceira = { ...outra, texto: "Evitar respiração", categoria: "RECUSA" };
    expect(validarPropostas([ok, ok], MSG)).toHaveLength(1);
    expect(validarPropostas([ok, outra, terceira], MSG)).toHaveLength(2);
  });

  it.each([null, undefined, "texto", 5, {}, [null, 3, "x"]])(
    "entrada inválida %j não rebenta",
    (entrada) => {
      expect(validarPropostas(entrada, MSG)).toEqual([]);
    },
  );
});

describe("selecionarParaContexto", () => {
  const agora = new Date("2026-11-22T12:00:00Z");
  const mem = (
    texto: string,
    extra: Partial<{
      pessoaCuidadaId: string | null;
      expiraEm: Date;
      atualizadoEm: Date;
    }> = {},
  ) => ({
    categoria: "PREFERENCIA" as const,
    texto,
    pessoaCuidadaId: null,
    expiraEm: new Date("2027-01-01T00:00:00Z"),
    atualizadoEm: new Date("2026-11-01T00:00:00Z"),
    ...extra,
  });

  it("descarta expiradas", () => {
    const r = selecionarParaContexto(
      [mem("a"), mem("b", { expiraEm: new Date("2026-11-21T00:00:00Z") })],
      null,
      agora,
    );
    expect(r.map((m) => m.texto)).toEqual(["a"]);
  });

  it("gerais mais as da pessoa escolhida; nunca as de outra pessoa", () => {
    const todas = [
      mem("geral"),
      mem("da A", { pessoaCuidadaId: "A" }),
      mem("da B", { pessoaCuidadaId: "B" }),
    ];
    expect(selecionarParaContexto(todas, "B", agora).map((m) => m.texto).sort()).toEqual(
      ["da B", "geral"],
    );
    expect(selecionarParaContexto(todas, null, agora).map((m) => m.texto)).toEqual(
      ["geral"],
    );
  });

  it("mais recentes primeiro e no máximo 12", () => {
    const muitas = Array.from({ length: 20 }, (_, i) =>
      mem(`m${i}`, { atualizadoEm: new Date(2026, 9, 1 + i) }),
    );
    const r = selecionarParaContexto(muitas, null, agora);
    expect(r).toHaveLength(MAX_MEMORIAS_PEDIDO);
    expect(r[0].texto).toBe("m19");
  });
});

describe("calcularExpiracao e validarTexto", () => {
  it("expira 90 dias depois", () => {
    const d = new Date("2026-11-22T00:00:00Z");
    expect(calcularExpiracao(d).getTime() - d.getTime()).toBe(
      RETENCAO_DIAS * 24 * 60 * 60 * 1000,
    );
  });

  it("validarTexto aceita 1 a 200 caracteres", () => {
    expect(validarTexto("  ok  ")).toBe("ok");
    expect(validarTexto("")).toBeNull();
    expect(validarTexto("x".repeat(201))).toBeNull();
    expect(validarTexto(5)).toBeNull();
  });
});

describe("assuntos em aberto", () => {
  it("validarPropostas aceita a categoria ASSUNTO_EM_ABERTO com citação literal", () => {
    const r = validarPropostas(
      [
        {
          categoria: "ASSUNTO_EM_ABERTO",
          texto: "Consulta do pai na quinta",
          citacao: "consulta do meu pai é na quinta",
        },
      ],
      "A consulta do meu pai é na quinta, estou nervosa.",
    );
    expect(r).toEqual([
      { categoria: "ASSUNTO_EM_ABERTO", texto: "Consulta do pai na quinta" },
    ]);
  });

  it("textoParaSaudacao troca o marcador da pessoa cuidada", () => {
    expect(textoParaSaudacao("Consulta de [pessoa cuidada] na quinta", "Maria")).toBe(
      "Consulta de Maria na quinta",
    );
    expect(textoParaSaudacao("Consulta de [pessoa cuidada] na quinta")).toBe(
      "Consulta de a pessoa de quem cuidas na quinta",
    );
  });

  it("não usa textos com outros marcadores ou vazios", () => {
    expect(textoParaSaudacao("Contactar [email] amanhã")).toBeNull();
    expect(textoParaSaudacao("[cuidador] vai ao médico")).toBeNull();
    expect(textoParaSaudacao("   ")).toBeNull();
  });
});

describe("memoriaDeMicropausa", () => {
  it("regista a experiência declarada sem interpretação clínica", () => {
    expect(memoriaDeMicropausa("Respiração guiada", "MELHOR")).toEqual({
      categoria: "ESTRATEGIA_UTIL",
      texto: 'Micropausa "Respiração guiada": ajudou',
    });
    expect(memoriaDeMicropausa("Alongar", "PIOR")).toEqual({
      categoria: "ESTRATEGIA_NAO_UTIL",
      texto: 'Micropausa "Alongar": fez sentir pior',
    });
    expect(memoriaDeMicropausa(undefined, "IGUAL").texto).toBe(
      "Micropausa: não fez diferença",
    );
  });
});
