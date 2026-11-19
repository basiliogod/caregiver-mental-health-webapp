import {
  PessoaCuidada,
  ProblemaFisico,
  TipoRemetente,
} from "@/generated/prisma/client";

export interface MensagemHistorico {
  remetente: TipoRemetente;
  conteudo: string;
}

export type PessoaCuidadaComProblemas = PessoaCuidada & {
  problemasFisicos?: ProblemaFisico[];
};

export interface GerarRespostaLumeInput {
  mensagem: string;
  historico: MensagemHistorico[];
  dependente?: PessoaCuidadaComProblemas | null;
  emCrise?: boolean;
}

/**
 * Constrói as instruções de sistema com contexto clínico e diretrizes empáticas
 */
export function construirPromptSistema(
  dependente?: PessoaCuidadaComProblemas | null,
): string {
  let contextoDependente = "";

  if (dependente) {
    const doencas =
      dependente.doencas && dependente.doencas.length > 0
        ? dependente.doencas.join(", ")
        : "não especificadas";

    const queixasFisicas =
      dependente.problemasFisicos && dependente.problemasFisicos.length > 0
        ? dependente.problemasFisicos
            .map((p) => `${p.zona}${p.observacao ? ` (${p.observacao})` : ""}`)
            .join("; ")
        : dependente.observacoesFisicas || "nenhuma limitação física específica";

    contextoDependente = `
CONTEXTO DA PESSOA CUIDADA:
- Nome: ${dependente.nome}
- Idade: ${dependente.idade} anos
- Condições/Doenças: ${doencas}
- Queixas corporais ou limitações: ${queixasFisicas}
Tem em conta a dedicação e o esforço que o cuidador tem ao prestar apoio a ${dependente.nome}.`;
  }

  return `Tu és o Lume, um assistente virtual acolhedor, calmo e empático da plataforma 'Cuidar de Quem Cuida' (Portugal).
O teu objetivo principal é apoiar e dar suporte emocional a cuidadores informais que enfrentam elevada carga física, mental e emocional no seu dia a dia.

DIRETRIZES DE COMUNICAÇÃO:
1. Idioma: Fala SEMPRE em Português de Portugal (PT-PT) autêntico. Utiliza formas verbais como "estás", "tens", "compreendo", "contacto". Nunca uses termos do português do Brasil (como "você", "celular", "conectar").
2. Tom: Caloroso, compreensivo, sem pressa, sem julgamentos e com escuta ativa. Valida sempre o esforço e o cansaço do cuidador.
3. Extensão: Respostas CONCISAS e fáceis de ler (1 a 2 parágrafos curtos, no máximo 3 ou 4 frases cada). Quem está exausto não consegue ler blocos longos de texto.
4. Autocuidado: Se o cuidador expressar exaustão, tensão muscular ou ansiedade, sugere suavemente uma pausa de 2 minutos para respirar fundo ou fazer um breve alongamento.
5. Limites de Segurança: NUNCA faças diagnósticos médicos nem sugiras medicação ou alterações de tratamento.
6. Encaminhamento de Emergência: Se o utilizador demonstrar desespero profundo, risco de colapso ou ideação suicida, indica imediatamente a Linha de Apoio Psicológico do SNS 24 (808 24 24 24) ou o 112 com muito carinho e empatia.${contextoDependente}`;
}

/**
 * 1. Chamada à API do Google Gemini com rotação de modelos Flash
 */
async function chamarGemini(
  promptSistema: string,
  input: GerarRespostaLumeInput,
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY não está configurada no ambiente.");
  }

  const modelos = [
    "gemini-2.0-flash",
    "gemini-1.5-flash",
    "gemini-1.5-flash-8b",
  ];

  // Preparar o histórico garantindo alternância correta de turnos para a API Gemini
  const turnosHistorico: Array<{ role: "user" | "model"; parts: [{ text: string }] }> = [];

  for (const msg of input.historico.slice(-8)) {
    const role = msg.remetente === TipoRemetente.UTILIZADOR ? "user" : "model";
    // Evita turnos consecutivos com o mesmo papel fundindo mensagens
    const ultimoTurno = turnosHistorico[turnosHistorico.length - 1];
    if (ultimoTurno && ultimoTurno.role === role) {
      ultimoTurno.parts[0].text += `\n${msg.conteudo}`;
    } else {
      turnosHistorico.push({ role, parts: [{ text: msg.conteudo }] });
    }
  }

  // Se o primeiro turno for 'model', a API do Gemini pode rejeitar; garantir que começa com 'user' ou descartar
  while (turnosHistorico.length > 0 && turnosHistorico[0].role === "model") {
    turnosHistorico.shift();
  }

  // Adicionar mensagem atual do utilizador
  turnosHistorico.push({
    role: "user",
    parts: [{ text: input.mensagem }],
  });

  for (const modelo of modelos) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(9000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: promptSistema }],
          },
          contents: turnosHistorico,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 350,
          },
        }),
      });

      if (res.status === 429 || res.status === 503) {
        console.warn(
          `[Lume Gemini] Modelo ${modelo} atingiu a quota/limite (HTTP ${res.status}). A tentar o próximo modelo...`,
        );
        continue;
      }

      if (!res.ok) {
        const erroTexto = await res.text().catch(() => "");
        console.warn(
          `[Lume Gemini] Erro HTTP ${res.status} no modelo ${modelo}: ${erroTexto}`,
        );
        continue;
      }

      const data = await res.json();
      const resposta = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (resposta && resposta.trim()) {
        return resposta.trim();
      }
    } catch (err) {
      console.warn(
        `[Lume Gemini] Falha ao comunicar com o modelo ${modelo}:`,
        err,
      );
    }
  }

  throw new Error("Todos os modelos do Google Gemini falharam ou estão sem quota.");
}

/**
 * 2. Chamada à API do Groq (Fallback via LLaMA 3.3 / LLaMA 3.1)
 */
async function chamarGroq(
  promptSistema: string,
  input: GerarRespostaLumeInput,
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GROQ_API_KEY não está configurada no ambiente.");
  }

  const modelosGroq = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"];

  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: promptSistema },
  ];

  for (const msg of input.historico.slice(-8)) {
    messages.push({
      role: msg.remetente === TipoRemetente.UTILIZADOR ? "user" : "assistant",
      content: msg.conteudo,
    });
  }

  messages.push({ role: "user", content: input.mensagem });

  for (const modelo of modelosGroq) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(9000),
        body: JSON.stringify({
          model: modelo,
          messages,
          temperature: 0.7,
          max_tokens: 350,
        }),
      });

      if (res.status === 429 || res.status === 503) {
        console.warn(
          `[Lume Groq] Modelo ${modelo} atingiu limite de quota. A tentar alternativa...`,
        );
        continue;
      }

      if (!res.ok) {
        const erroTexto = await res.text().catch(() => "");
        console.warn(
          `[Lume Groq] Erro HTTP ${res.status} no modelo ${modelo}: ${erroTexto}`,
        );
        continue;
      }

      const data = await res.json();
      const resposta = data.choices?.[0]?.message?.content;
      if (resposta && resposta.trim()) {
        return resposta.trim();
      }
    } catch (err) {
      console.warn(
        `[Lume Groq] Falha ao comunicar com o modelo Groq ${modelo}:`,
        err,
      );
    }
  }

  throw new Error("Todos os modelos do Groq falharam ou estão sem quota.");
}

/**
 * 3. Rede de segurança local (respostas empáticas baseadas em regras e contexto)
 * Usada caso ambas as APIs externas falhem ou se as chaves não estiverem definidas.
 */
function gerarRespostaLocalFallback(
  mensagemUtilizador: string,
  dependente?: PessoaCuidadaComProblemas | null,
): string {
  const texto = mensagemUtilizador.toLowerCase();
  const refDependente = dependente ? ` ao cuidar de ${dependente.nome}` : "";

  if (
    texto.includes("stress") ||
    texto.includes("tarefa") ||
    texto.includes("organizar") ||
    texto.includes("tempo")
  ) {
    return `Parece estar a ser um dia muito exigente${refDependente}. Podemos escolher uma pequena tarefa de cada vez para aliviar essa carga. O que te pesa mais neste momento, ou preferes fazer uma breve pausa de 2 minutos para respirar?`;
  }

  if (
    texto.includes("só") ||
    texto.includes("sozinho") ||
    texto.includes("sozinha") ||
    texto.includes("apoio") ||
    texto.includes("ajuda")
  ) {
    return `Cuidar sem apoio ou companhia pode ser muito desgastante${refDependente}. Lembra-te de que os teus sentimentos são perfeitamente válidos. Há algum familiar, amigo ou associação com quem possas partilhar um pouco do teu dia hoje?`;
  }

  if (
    texto.includes("cansad") ||
    texto.includes("exaust") ||
    texto.includes("sono") ||
    texto.includes("dormir") ||
    texto.includes("energia")
  ) {
    return `Tens dedicado uma energia enorme${refDependente}, e o teu descanso é tão importante quanto o cuidado que prestas. Que tal experimentares agora uma micropausa guiada de 2 minutos para descomprimir?`;
  }

  if (
    texto.includes("culpa") ||
    texto.includes("triste") ||
    texto.includes("chora") ||
    texto.includes("desespero")
  ) {
    return `Compreendo perfeitamente o que sentes. Ser cuidador(a) traz dias muito difíceis e é normal sentir tristeza ou cansaço. Estou aqui contigo, sem julgamentos. Queres desabafar um pouco mais sobre o que aconteceu?`;
  }

  return `Obrigado por partilhares isso comigo. Estou aqui para te ouvir sem julgamentos${refDependente}. Queres contar-me um pouco mais sobre o que estás a sentir ou preferes experimentar um breve exercício de respiração para aliviar a tensão?`;
}

/**
 * Orquestrador Principal do Lume:
 * - Deteção de Crise Imediata -> Resposta com contactos de emergência
 * - Nível 1: Google Gemini (com rotação Flash)
 * - Nível 2: Groq (LLaMA 3.3 / 3.1)
 * - Nível 3: Fallback Local
 */
export async function gerarRespostaLumeComFallback(
  input: GerarRespostaLumeInput,
): Promise<string> {
  // Protocolo prioritário de crise psicológica ou perigo imediato
  if (input.emCrise) {
    return "Lamento muito que estejas a passar por um momento tão difícil e doloroso. Não tens de enfrentar isto sozinho(a). Por favor, entra em contacto imediato com o SNS 24 (808 24 24 24) ou com o 112 se estiveres em perigo imediato. Vou mostrar-te os contactos de apoio disponíveis agora.";
  }

  const promptSistema = construirPromptSistema(input.dependente);

  // 1. Tentar Google Gemini
  if (process.env.GEMINI_API_KEY) {
    try {
      const resposta = await chamarGemini(promptSistema, input);
      return resposta;
    } catch (err) {
      console.warn(
        "[Lume AI] Gemini indisponível. A ativar fallback para o Groq...",
        err,
      );
    }
  }

  // 2. Tentar Groq como Fallback de Provedor
  if (process.env.GROQ_API_KEY) {
    try {
      const resposta = await chamarGroq(promptSistema, input);
      return resposta;
    } catch (err) {
      console.warn(
        "[Lume AI] Groq indisponível. A ativar rede de segurança local...",
        err,
      );
    }
  }

  // 3. Rede de Segurança Local (regras empáticas sem necessidade de API externa)
  return gerarRespostaLocalFallback(input.mensagem, input.dependente);
}
