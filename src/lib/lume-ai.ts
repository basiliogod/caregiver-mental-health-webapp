import {
  ImpactoAlivio,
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

export interface ExercicioResumo {
  titulo: string;
  duracaoMinutos?: number;
  instrucoes?: string;
  avaliacaoFinal?: ImpactoAlivio | null;
}

export interface GerarRespostaLumeInput {
  mensagem: string;
  historico: MensagemHistorico[];
  dependente?: PessoaCuidadaComProblemas | null;
  emCrise?: boolean;
  exercicios?: ExercicioResumo[];
}

/**
 * Constrói as instruções de sistema com contexto clínico, histórico de exercícios e diretrizes empáticas
 */
export function construirPromptSistema(
  dependente?: PessoaCuidadaComProblemas | null,
  exercicios?: ExercicioResumo[],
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

  let contextoExercicios = "";
  if (exercicios && exercicios.length > 0) {
    const listaExercicios = exercicios
      .map(
        (ex) =>
          `- Exercício: "${ex.titulo}" (Duração: ${ex.duracaoMinutos ?? 2} min) -> Avaliação do cuidador: ${ex.avaliacaoFinal ?? "Sem avaliação registada"}`,
      )
      .join("\n");

    contextoExercicios = `

HISTÓRICO DE EXERCÍCIOS / MICROPAUSAS NESTA CONVERSA:
${listaExercicios}
DIRETRIZES IMPORTANTES SOBRE EXERCÍCIOS:
- O cuidador já realizou o(s) exercício(s) acima listado(s).
- NUNCA voltes a sugerir repetidamente o mesmo exercício recente.
- Se o cuidador avaliou o exercício como 'IGUAL' ou 'PIOR', NUNCA insistas no mesmo exercício nem imponhas novas pausas imediatas. Respeita que a técnica não resultou, valida a frustração e foca-te em escuta ativa, apoio emocional e conversa acolhedora.
- Se avaliou como 'MELHOR', podes reconhecer positivamente o alívio, sem forçar novas pausas.`;
  }

  return `Tu és o Lume, um assistente virtual acolhedor, calmo e empático da plataforma 'Cuidar de Quem Cuida' (Portugal).
O teu objetivo principal é apoiar e dar suporte emocional a cuidadores informais que enfrentam elevada carga física, mental e emocional no seu dia a dia.

DIRETRIZES DE COMUNICAÇÃO:
1. Idioma: Fala SEMPRE em Português de Portugal (PT-PT) autêntico. Utiliza formas verbais como "estás", "tens", "compreendo", "contacto". Nunca uses termos do português do Brasil (como "você", "celular", "conectar").
2. Tom: Caloroso, compreensivo, sem pressa, sem julgamentos e com escuta ativa. Valida sempre o esforço e o cansaço do cuidador.
3. Extensão: Respostas CONCISAS e fáceis de ler (1 a 2 parágrafos curtos, no máximo 3 ou 4 frases cada). Quem está exausto não consegue ler blocos longos de texto.
4. Autocuidado: Se o cuidador expressar exaustão, tensão muscular ou ansiedade e AINDA NÃO tiver realizado um exercício ou micropausa, podes sugerir suavemente uma pausa de 2 minutos para respirar fundo ou fazer um breve alongamento. Se já realizou ou avaliou negativamente, NÃO insistas.
5. Limites de Segurança: NUNCA faças diagnósticos médicos nem sugiras medicação ou alterações de tratamento.
6. Encaminhamento de Emergência: Se o utilizador demonstrar desespero profundo, risco de colapso ou ideação suicida, indica imediatamente a Linha de Apoio Psicológico do SNS 24 (808 24 24 24) ou o 112 com muito carinho e empatia.
7. Histórico de Exercícios e Micropausas: Tem sempre em consideração as micropausas já realizadas pelo cuidador. Nunca sugiras o mesmo exercício acabado de fazer e respeita escrupulosamente a avaliação do utilizador (se sentiu IGUAL ou PIOR, acolhe e escuta em vez de propor novo exercício).${contextoDependente}${contextoExercicios}`;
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

  // Configurável por ambiente; os modelos antigos (2.0/1.5) já não existem.
  const modelos = [process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite"];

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
      // Chave no cabeçalho (e não no URL) para não ficar em registos de acesso.
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal: AbortSignal.timeout(9000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: promptSistema }],
          },
          contents: turnosHistorico,
          generationConfig: {
            temperature: 0.7,
            // Folga para tokens de raciocínio; o tamanho da resposta é guiado pelo prompt.
            maxOutputTokens: 1024,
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
      const candidato = data.candidates?.[0];
      // Só aceita respostas completas: truncadas ou bloqueadas por segurança não passam.
      if (candidato?.finishReason && candidato.finishReason !== "STOP") {
        console.warn(
          `[Lume Gemini] Resposta rejeitada (finishReason=${candidato.finishReason}).`,
        );
        continue;
      }
      const resposta = candidato?.content?.parts?.[0]?.text;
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

  // Os Llama anteriores foram descontinuados nos planos gratuitos.
  const modelosGroq = [process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b"];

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
          // gpt-oss gasta tokens a raciocinar: esforço baixo e folga no limite.
          reasoning_effort: "low",
          max_tokens: 1024,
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
      const escolha = data.choices?.[0];
      if (escolha?.finish_reason && escolha.finish_reason !== "stop") {
        console.warn(
          `[Lume Groq] Resposta rejeitada (finish_reason=${escolha.finish_reason}).`,
        );
        continue;
      }
      const resposta = escolha?.message?.content;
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
  exercicios?: ExercicioResumo[],
): string {
  const texto = mensagemUtilizador.toLowerCase();
  const refDependente = dependente ? ` ao cuidar de ${dependente.nome}` : "";
  const temExercicioRecente = Boolean(exercicios && exercicios.length > 0);
  const teveAvaliacaoNegativaOuNeutra = Boolean(
    temExercicioRecente &&
      exercicios?.some(
        (e) => e.avaliacaoFinal === "IGUAL" || e.avaliacaoFinal === "PIOR",
      ),
  );

  // Se o utilizador refere diretamente o resultado da pausa ou teve avaliação negativa/neutra
  if (
    teveAvaliacaoNegativaOuNeutra ||
    texto.includes("não ajudou") ||
    texto.includes("não adiantou") ||
    texto.includes("continua na mesma") ||
    texto.includes("igual") ||
    texto.includes("pior")
  ) {
    return `Compreendo perfeitamente${refDependente}. É frustrante quando tentamos abrandar e o cansaço ou a tensão teimam em não passar. Não precisas de forçar nenhum exercício agora. Se te apetecer partilhar, o que está a pesar mais na tua mente neste momento? Estou aqui para te ouvir.`;
  }

  if (
    texto.includes("stress") ||
    texto.includes("tarefa") ||
    texto.includes("organizar") ||
    texto.includes("tempo")
  ) {
    if (temExercicioRecente) {
      return `Parece estar a ser um dia muito exigente${refDependente}. Podemos escolher uma pequena prioridade de cada vez para descomprimir essa rotina. O que te parece mais urgente agora, ou preferes desabafar um pouco?`;
    }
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
    if (temExercicioRecente) {
      return `Tens dedicado uma energia enorme${refDependente}, e esse cansaço profundo é legítimo. Como já experimentaste uma pausa há pouco, não vamos insistir nisso agora. Queres apenas descansar a mente e contar-me como foi o teu dia?`;
    }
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

  if (temExercicioRecente) {
    return `Obrigado por partilhares isso comigo. Estou aqui para te ouvir com toda a atenção${refDependente}. Conta-me mais sobre o que estás a sentir neste momento.`;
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

  const promptSistema = construirPromptSistema(
    input.dependente,
    input.exercicios,
  );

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
  return gerarRespostaLocalFallback(
    input.mensagem,
    input.dependente,
    input.exercicios,
  );
}
