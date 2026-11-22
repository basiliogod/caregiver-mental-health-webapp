import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  construirPromptSistema,
  gerarRespostaLumeComFallback,
} from "./lume-ai";

const base = { mensagem: "Estou cansado.", historico: [] };

const gemini = (finishReason: string, text = "Resposta Gemini") =>
  new Response(
    JSON.stringify({
      candidates: [{ finishReason, content: { parts: [{ text }] } }],
    }),
  );
const groq = (finish_reason: string, content = "Resposta Groq") =>
  new Response(
    JSON.stringify({ choices: [{ finish_reason, message: { content } }] }),
  );

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("GEMINI_API_KEY", "chave-gemini");
  vi.stubEnv("GROQ_API_KEY", "chave-groq");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("gerarRespostaLumeComFallback", () => {
  it("em crise devolve o protocolo sem chamar fornecedores", async () => {
    const texto = await gerarRespostaLumeComFallback({ ...base, emCrise: true });
    expect(texto).toContain("808 24 24 24");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("usa o Gemini, com a chave no cabeçalho e fora do URL", async () => {
    fetchMock.mockResolvedValueOnce(gemini("STOP"));
    expect(await gerarRespostaLumeComFallback(base)).toBe("Resposta Gemini");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).not.toContain("chave-gemini");
    expect(init.headers["x-goog-api-key"]).toBe("chave-gemini");
  });

  it.each(["MAX_TOKENS", "SAFETY"])(
    "Gemini com %s passa ao Groq",
    async (motivo) => {
      fetchMock
        .mockResolvedValueOnce(gemini(motivo))
        .mockResolvedValueOnce(groq("stop"));
      expect(await gerarRespostaLumeComFallback(base)).toBe("Resposta Groq");
    },
  );

  it("Gemini com 429 passa ao Groq", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("", { status: 429 }))
      .mockResolvedValueOnce(groq("stop"));
    expect(await gerarRespostaLumeComFallback(base)).toBe("Resposta Groq");
  });

  it("Groq truncado e Gemini em erro caem no fallback local", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("", { status: 500 }))
      .mockResolvedValueOnce(groq("length"));
    const texto = await gerarRespostaLumeComFallback(base);
    expect(texto.trim()).not.toBe("");
    expect(texto).not.toBe("Resposta Groq");
    expect(texto).not.toMatch(/\d{3} \d{2} \d{2} \d{2}/);
  });

  it("rejeição do fetch cai no fallback local", async () => {
    fetchMock.mockRejectedValue(new Error("rede"));
    expect((await gerarRespostaLumeComFallback(base)).trim()).not.toBe("");
  });

  it("sem chaves usa o fallback local sem chamar fetch", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    vi.stubEnv("GROQ_API_KEY", "");
    expect((await gerarRespostaLumeComFallback(base)).trim()).not.toBe("");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("construirPromptSistema", () => {
  it("manda não insistir após exercício avaliado como PIOR", () => {
    const prompt = construirPromptSistema(null, [
      { titulo: "Respiração", avaliacaoFinal: "PIOR" },
    ]);
    expect(prompt).toContain("NUNCA insistas no mesmo exercício");
  });
});

// Pendentes: Fase 2 (minimização) e Fase 4 (fallback), ver docs/lume/protocolo.md.
describe("Fases seguintes", () => {
  it.todo("o prompt não contém o nome nem as doenças da pessoa cuidada");
  it.todo("dados de perfil vão num bloco separado das instruções, marcado como não confiável");
  it.todo("«Hoje só queria conversar» não assume solidão");
  it.todo("«não quero exercícios» é respeitado pelo fallback local");
});
