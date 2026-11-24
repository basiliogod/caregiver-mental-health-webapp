// O que o Lume envia a fornecedores externos (Gemini/Groq). A remoção de identificadores
// reduz risco, mas não garante anonimização: os ensaios continuam só com dados sintéticos.

export interface ContextoExterno {
  temPessoaCuidada: boolean;
  faixaEtaria: "crianca" | "adulto" | "idoso" | null;
  zonasFisicas: string[];
}

export interface NomeConhecido {
  nome: string;
  etiqueta: string;
}

interface PessoaParaContexto {
  idade: number;
  problemasFisicos?: Array<{ zona: string }>;
}

/** DTO próprio: nunca contém nome, idade exata, sexo, doenças nem observações livres. */
export function construirContextoExterno(
  pessoa?: PessoaParaContexto | null,
): ContextoExterno {
  if (!pessoa) {
    return { temPessoaCuidada: false, faixaEtaria: null, zonasFisicas: [] };
  }
  return {
    temPessoaCuidada: true,
    faixaEtaria:
      pessoa.idade < 18 ? "crianca" : pessoa.idade >= 65 ? "idoso" : "adulto",
    zonasFisicas: (pessoa.problemasFisicos ?? [])
      .slice(0, 8)
      .map((p) => p.zona.slice(0, 40)),
  };
}

const VARIANTES: Record<string, string> = {
  a: "aáàâãä",
  e: "eéèêë",
  i: "iíìîï",
  o: "oóòôõö",
  u: "uúùûü",
  c: "cç",
};

function padraoSemAcentos(palavra: string): string {
  return [...palavra]
    .map((c) => {
      const base = c.normalize("NFD")[0].toLowerCase();
      const v = VARIANTES[base];
      return v ? `[${v}]` : c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("");
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const CODIGO_POSTAL = /(?<!\d)\d{4}-\d{3}(?!\d)/g;
// Telefones nacionais (2xx/9xx); 808 e 112 ficam intactos.
const TELEFONE =
  /(?<!\d)(?:(?:\+|00)351[\s.-]?)?[29]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}(?!\d)/g;

/** Substitui emails, telefones, códigos postais e nomes conhecidos (sem distinguir acentos/maiúsculas). */
export function redigir(texto: string, nomes: NomeConhecido[] = []): string {
  let r = texto
    .replace(EMAIL, "[email]")
    .replace(CODIGO_POSTAL, "[codigo postal]")
    .replace(TELEFONE, "[contacto]");
  for (const { nome, etiqueta } of nomes) {
    // Nome completo e cada palavra com 3+ letras (quem escreve só o primeiro nome).
    const palavras = nome.split(/\s+/).filter((p) => p.length >= 3);
    for (const p of palavras) {
      r = r.replace(
        new RegExp(`(?<!\\p{L})${padraoSemAcentos(p)}(?!\\p{L})`, "giu"),
        etiqueta,
      );
    }
  }
  return r;
}
