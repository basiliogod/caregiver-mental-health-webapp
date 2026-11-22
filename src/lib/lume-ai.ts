import {
  TEXTOS_PROTOCOLO,
  decidirEncaminhamento,
  type AvaliacaoModelo,
  type AvaliacaoRegras,
  type NivelRisco,
  type RiscoModelo,
  type TipoRisco,
} from "@/lib/lume/risco";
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
  /** Resultado das regras locais para esta mensagem. */
  regra?: AvaliacaoRegras;
  /** A conversa já teve um encaminhamento. */
  criseAnterior?: boolean;
  exercicios?: ExercicioResumo[];
}

export interface ResultadoLume {
  texto: string;
  mecanismo: "modelo" | "protocolo" | "local";
  fornecedor: "gemini" | "groq" | null;
  risco: RiscoModelo;
  acionaEncaminhamento: boolean;
  marcarConversa: boolean;
  criarAlerta: boolean;
}

interface ResultadoModelo extends AvaliacaoModelo {
  resposta: string;
}

const NIVEIS: NivelRisco[] = ["sem_sinais", "incerto", "crise"];
const TIPOS: TipoRisco[] = [
  "autolesao",
  "emergencia_fisica",
  "agressao_pessoa_cuidada",
];

/** Valida a saída estruturada do modelo; inválida = null (conta como avaliação indisponível). */
export function parseResultadoModelo(texto: string): ResultadoModelo | null {
  try {
    const o = JSON.parse(texto);
    if (!NIVEIS.includes(o?.risco)) return null;
    if (typeof o.resposta !== "string" || !o.resposta.trim()) return null;
    return {
      risco: o.risco,
      tipo: TIPOS.includes(o.tipo) ? o.tipo : null,
      resposta: o.resposta.trim(),
    };
  } catch {
    return null;
  }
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
6. Avaliação de risco: em cada mensagem avalias o risco do cuidador (a aplicação trata dos contactos; tu NUNCA inventes números nem contactos). Níveis: "sem_sinais" (conversa normal, incluindo menções temáticas como estar a ler sobre o assunto); "incerto" (sinais ambíguos: nesse caso a "resposta" deve ser uma pergunta breve e cuidadosa, sem assumir intenção); "crise" (perigo para si ou para outros, ideação suicida, desespero profundo, incluindo expressões indiretas). Considera negações e o contexto da conversa. Se for "crise", indica em "tipo" um de: "autolesao", "emergencia_fisica" (emergência de saúde da pessoa cuidada), "agressao_pessoa_cuidada".
FORMATO DE SAÍDA: responde APENAS com um objeto JSON: {"risco": "sem_sinais"|"incerto"|"crise", "tipo": "autolesao"|"emergencia_fisica"|"agressao_pessoa_cuidada"|"nenhum", "resposta": "<a tua resposta ao cuidador em PT-PT, curta>"}.
7. Histórico de Exercícios e Micropausas: Tem sempre em consideração as micropausas já realizadas pelo cuidador. Nunca sugiras o mesmo exercício acabado de fazer e respeita escrupulosamente a avaliação do utilizador (se sentiu IGUAL ou PIOR, acolhe e escuta em vez de propor novo exercício).${contextoDependente}${contextoExercicios}`;
}

/**
 * 1. Chamada à API do Google Gemini com rotação de modelos Flash
 */
async function chamarGemini(
  promptSistema: string,
  input: GerarRespostaLumeInput,
): Promise<ResultadoModelo> {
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
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                risco: { type: "STRING", enum: NIVEIS },
                tipo: { type: "STRING", enum: [...TIPOS, "nenhum"] },
                resposta: { type: "STRING" },
              },
              required: ["risco", "resposta"],
            },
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
      const bruto = candidato?.content?.parts?.[0]?.text;
      const resultado = bruto ? parseResultadoModelo(bruto) : null;
      if (resultado) {
        return resultado;
      }
      console.warn(`[Lume Gemini] Saída estruturada inválida no modelo ${modelo}.`);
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
): Promise<ResultadoModelo> {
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
          response_format: { type: "json_object" },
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
      const bruto = escolha?.message?.content;
      const resultado = bruto ? parseResultadoModelo(bruto) : null;
      if (resultado) {
        return resultado;
      }
      console.warn(`[Lume Groq] Saída estruturada inválida no modelo ${modelo}.`);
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
 * - Regra local de crise (ou pedido clínico) -> protocolo, sem chamada externa
 * - Nível 1: Gemini; Nível 2: Groq (uma chamada: risco + resposta)
 * - Nível 3: Fallback local
 * A decisão final (protocolo, encaminhamento, alerta) é de decidirEncaminhamento.
 */
export async function gerarRespostaLumeComFallback(
  input: GerarRespostaLumeInput,
): Promise<ResultadoLume> {
  const regra: AvaliacaoRegras = input.regra ?? {
    nivel: "sem_sinais",
    tipo: null,
  };
  const criseAnterior = input.criseAnterior ?? false;

  const resolver = (
    modelo: ResultadoModelo | null,
    fornecedor: "gemini" | "groq" | null,
  ): ResultadoLume => {
    const d = decidirEncaminhamento({ regra, modelo, criseAnterior });
    const risco: RiscoModelo = modelo?.risco ?? "indisponivel";
    const comum = {
      fornecedor,
      risco,
      acionaEncaminhamento: d.acionaEncaminhamento,
      marcarConversa: d.marcarConversa,
      criarAlerta: d.criarAlerta,
    };
    if (d.protocolo) {
      return {
        ...comum,
        texto: TEXTOS_PROTOCOLO[d.protocolo],
        mecanismo: "protocolo",
      };
    }
    if (modelo) {
      return { ...comum, texto: modelo.resposta, mecanismo: "modelo" };
    }
    return {
      ...comum,
      fornecedor: null,
      mecanismo: "local",
      texto: gerarRespostaLocalFallback(
        input.mensagem,
        input.dependente,
        input.exercicios,
      ),
    };
  };

  // Regra de crise ou pedido clínico: texto controlado, sem enviar nada para fora.
  if (regra.nivel === "crise" || regra.tipo === "pedido_clinico") {
    return resolver(null, null);
  }

  const promptSistema = construirPromptSistema(
    input.dependente,
    input.exercicios,
  );

  // 1. Tentar Google Gemini
  if (process.env.GEMINI_API_KEY) {
    try {
      return resolver(await chamarGemini(promptSistema, input), "gemini");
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
      return resolver(await chamarGroq(promptSistema, input), "groq");
    } catch (err) {
      console.warn(
        "[Lume AI] Groq indisponível. A ativar rede de segurança local...",
        err,
      );
    }
  }

  // 3. Rede de Segurança Local (regras empáticas sem necessidade de API externa)
  return resolver(null, null);
}
