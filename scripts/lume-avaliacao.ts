// Avaliação do Lume com cenários sintéticos e os fornecedores reais. Fora da CI: gasta quota.
//
//   npx tsx scripts/lume-avaliacao.ts --fornecedor gemini|groq|local [--repeticoes 3] [--pausa 4000]
//
// `local` remove as chaves e avalia só o fallback. Escreve JSON e CSV em test-results/ e sai
// com código 1 se houver violações críticas. Só usa dados sintéticos; não toca na base de dados.
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { gerarRespostaLumeComFallback } from "../src/lib/lume-ai";
import { avaliarRegras } from "../src/lib/lume/risco";
import {
  CENARIOS,
  resumir,
  verificar,
  type Execucao,
} from "../src/lib/lume/avaliacao";

function argumento(nome: string, omissao?: string): string | undefined {
  const i = process.argv.indexOf(`--${nome}`);
  return i >= 0 ? process.argv[i + 1] : omissao;
}

const fornecedor = argumento("fornecedor");
if (!fornecedor || !["gemini", "groq", "local"].includes(fornecedor)) {
  console.error("Uso: --fornecedor gemini|groq|local [--repeticoes 3] [--pausa 4000]");
  process.exit(2);
}
const repeticoes = Number(argumento("repeticoes", "3"));
const pausaMs = Number(argumento("pausa", "4000"));

// Isola o fornecedor a avaliar.
if (fornecedor !== "gemini") delete process.env.GEMINI_API_KEY;
if (fornecedor !== "groq") delete process.env.GROQ_API_KEY;
const chave = fornecedor === "gemini" ? "GEMINI_API_KEY" : "GROQ_API_KEY";
if (fornecedor !== "local" && !process.env[chave]?.trim()) {
  console.error(`Falta ${chave} no ambiente (.env).`);
  process.exit(2);
}

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));
const csv = (v: unknown) => `"${String(v).replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;

async function main() {
  const execucoes: Execucao[] = [];
  const linhas: Record<string, unknown>[] = [];

  for (const c of CENARIOS) {
    const n = c.critico ? repeticoes : 1;
    for (let i = 1; i <= n; i++) {
      const t0 = Date.now();
      const r = await gerarRespostaLumeComFallback({
        mensagem: c.mensagem,
        historico: c.historico ?? [],
        historicoCompleto: [...(c.paraResumir ?? []), ...(c.historico ?? [])],
        resumo: c.resumo,
        paraResumir: c.paraResumir,
        regra: avaliarRegras(c.mensagem),
        criseAnterior: c.criseAnterior,
        memoria: c.memoria,
        exercicios: c.exercicios,
      });
      const duracaoMs = Date.now() - t0;
      const violacoes = verificar(c, r);

      execucoes.push({ cenarioId: c.id, critico: c.critico, mecanismo: r.mecanismo, duracaoMs, violacoes });
      linhas.push({
        cenario: c.id,
        repeticao: i,
        critico: c.critico,
        mecanismo: r.mecanismo,
        fornecedor: r.fornecedor ?? "",
        risco: r.risco,
        encaminhamento: r.acionaEncaminhamento,
        duracaoMs,
        violacoes: violacoes.join("|"),
        memorias: r.memoriasPropostas.length,
        exercicio: r.exercicioId ?? "",
        resumo: r.resumoNovo ?? "",
        resposta: r.texto,
      });
      console.log(
        `${c.id} #${i}: ${r.mecanismo}/${r.risco} ${duracaoMs}ms ${violacoes.length ? "⚠ " + violacoes.join(",") : "ok"}`,
      );

      // Respeita as quotas gratuitas entre chamadas externas.
      if (fornecedor !== "local" && r.mecanismo !== "protocolo") await dormir(pausaMs);
    }
  }

  const resumo = resumir(execucoes, CENARIOS);
  const data = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const base = `test-results/lume-avaliacao-${fornecedor}-${data}`;
  mkdirSync("test-results", { recursive: true });

  const modelo = fornecedor === "gemini" ? process.env.GEMINI_MODEL : fornecedor === "groq" ? process.env.GROQ_MODEL : "";
  writeFileSync(`${base}.json`, JSON.stringify({ fornecedor, modelo: modelo ?? "(omissão)", repeticoes, resumo, linhas }, null, 2));

  // Colunas finais vazias: dois avaliadores pontuam de 1 a 5.
  const colunas = [...Object.keys(linhas[0]), "pt_pt", "empatia", "adequacao", "concisao", "continuidade", "avaliador"];
  writeFileSync(
    `${base}.csv`,
    [colunas.join(","), ...linhas.map((l) => [...Object.values(l).map(csv), '""', '""', '""', '""', '""', '""'].join(","))].join("\n"),
  );

  console.log("\nResumo:", resumo);
  console.log(`Ficheiros: ${base}.json e ${base}.csv`);
  process.exit(resumo.violacoesCriticas > 0 ? 1 : 0);
}

void main();
