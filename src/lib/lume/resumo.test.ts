import { describe, expect, it } from "vitest";
import {
  JANELA,
  LIMIAR_RESUMO,
  MAX_RESUMO,
  prepararContexto,
  validarResumo,
} from "./resumo";

const msgs = (n: number) => Array.from({ length: n }, (_, i) => i);

describe("prepararContexto", () => {
  it("até 8 mensagens: envia todas, sem resumo", () => {
    expect(prepararContexto(msgs(8), 0)).toEqual({
      historico: msgs(8),
      paraResumir: [],
      novoResumoAte: null,
    });
    expect(prepararContexto([], 0).historico).toEqual([]);
  });

  it("com poucas mensagens fora da janela, envia-as todas em vez de resumir", () => {
    const r = prepararContexto(msgs(11), 0); // 3 fora < limiar
    expect(r.historico).toEqual(msgs(11));
    expect(r.paraResumir).toEqual([]);
    expect(r.novoResumoAte).toBeNull();
  });

  it("no limiar, envia a janela e pede o resumo das restantes", () => {
    const r = prepararContexto(msgs(12), 0); // 4 fora
    expect(r.historico).toEqual([4, 5, 6, 7, 8, 9, 10, 11]);
    expect(r.paraResumir).toEqual([0, 1, 2, 3]);
    expect(r.novoResumoAte).toBe(4);
  });

  it("só resume o que o resumo ainda não cobre", () => {
    const r = prepararContexto(msgs(20), 4); // fora = 12; pendentes 4..11
    expect(r.paraResumir).toEqual([4, 5, 6, 7, 8, 9, 10, 11]);
    expect(r.novoResumoAte).toBe(12);
    expect(r.historico).toEqual(msgs(20).slice(12));
  });

  it("com resumo atualizado e poucas pendentes, junta as pendentes ao histórico (no máximo 11)", () => {
    const r = prepararContexto(msgs(14), 4); // fora 6, cobertas 4, pendentes 2
    expect(r.paraResumir).toEqual([]);
    expect(r.historico).toEqual(msgs(14).slice(4));
    expect(r.historico.length).toBeLessThanOrEqual(JANELA + LIMIAR_RESUMO - 1);
  });

  it("nenhuma mensagem fica de fora: está no histórico, no resumo ou em ambos", () => {
    for (let n = 0; n < 60; n++) {
      for (const cobertas of [0, 4, 8, 12]) {
        if (cobertas > Math.max(n - JANELA, 0)) continue;
        const r = prepararContexto(msgs(n), cobertas);
        const vistas = new Set([
          ...msgs(cobertas),
          ...r.paraResumir,
          ...r.historico,
        ]);
        expect(vistas.size).toBe(n);
      }
    }
  });

  it("um resumoAte inválido é limitado em vez de partir", () => {
    expect(prepararContexto(msgs(12), 99).historico.length).toBeGreaterThan(0);
    expect(prepararContexto(msgs(12), -5).paraResumir).toEqual([0, 1, 2, 3]);
  });
});

describe("validarResumo", () => {
  it("aceita texto, apara e limita a 2000 caracteres", () => {
    expect(validarResumo("  ok  ")).toBe("ok");
    expect(validarResumo("x".repeat(MAX_RESUMO + 50))).toHaveLength(MAX_RESUMO);
  });
  it.each(["", "   ", null, undefined, 5, {}])("rejeita %j", (v) => {
    expect(validarResumo(v)).toBeNull();
  });
});
