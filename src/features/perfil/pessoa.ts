/** Modelo do assistente "Pessoa cuidada" (M0) e regras partilhadas. */

export type Sexo = "FEMININO" | "MASCULINO" | "OUTRO";

export const SEXOS: readonly { value: Sexo; label: string }[] = [
  { value: "FEMININO", label: "Feminino" },
  { value: "MASCULINO", label: "Masculino" },
  { value: "OUTRO", label: "Prefiro não indicar" },
];

/** Zonas da silhueta; o rótulo é o valor guardado em `ProblemaFisico.zona`. */
export const ZONAS = ["Cabeça e pescoço", "Braços", "Tronco", "Pernas"] as const;
export type Zona = (typeof ZONAS)[number];

export const SUGESTOES_PROBLEMAS = [
  "Dor",
  "Tremores",
  "Pouca mobilidade",
  "Fraqueza",
  "Dormência",
] as const;

export const SUGESTOES_DOENCAS = [
  "Demência",
  "Parkinson",
  "AVC",
  "Artrite",
  "Insuficiência cardíaca",
  "Cancro",
] as const;

export interface ProblemaFisico {
  zona: string;
  observacao: string | null;
}

export interface PessoaCuidada {
  id: string;
  nome: string;
  idade: number;
  sexo: Sexo;
  doencas: string[];
  problemasFisicos: ProblemaFisico[];
}

/** Rascunho editado no assistente: a idade fica em texto enquanto se escreve. */
export interface Rascunho {
  nome: string;
  idade: string;
  sexo: Sexo | null;
  zonas: ProblemaFisico[];
  doencas: string[];
}

export const RASCUNHO_VAZIO: Rascunho = {
  nome: "",
  idade: "",
  sexo: null,
  zonas: [],
  doencas: [],
};

export function rascunhoDe(pessoa: PessoaCuidada): Rascunho {
  return {
    nome: pessoa.nome,
    idade: String(pessoa.idade),
    sexo: pessoa.sexo,
    zonas: ordenarZonas(pessoa.problemasFisicos),
    doencas: [...pessoa.doencas],
  };
}

export type ErrosDados = Partial<Record<"nome" | "idade" | "sexo", string>>;

/** Mesmas regras que a API (`/api/dependentes`), mostradas antes de avançar. */
export function validarDados(r: Pick<Rascunho, "nome" | "idade" | "sexo">): ErrosDados {
  const erros: ErrosDados = {};
  if (r.nome.trim().length < 2)
    erros.nome = "Indica o nome (mínimo 2 caracteres).";
  const idade = r.idade.trim();
  if (!/^\d{1,3}$/.test(idade) || Number(idade) > 130)
    erros.idade = "Indica uma idade entre 0 e 130 anos.";
  if (!r.sexo) erros.sexo = "Escolhe uma opção.";
  return erros;
}

export function sexoLabel(sexo: Sexo): string {
  return SEXOS.find((s) => s.value === sexo)?.label ?? sexo;
}

/** "82 anos · Feminino" (sem sexo quando a pessoa prefere não indicar). */
export function descricaoPessoa(p: { idade: number; sexo: Sexo }): string {
  const idade = p.idade === 1 ? "1 ano" : `${p.idade} anos`;
  return p.sexo === "OUTRO" ? idade : `${idade} · ${sexoLabel(p.sexo)}`;
}

function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`;
}

/** "2 zonas do corpo · 3 doenças". */
export function resumoSaude(p: { problemasFisicos: unknown[]; doencas: unknown[] }): string {
  return `${plural(p.problemasFisicos.length, "zona do corpo", "zonas do corpo")} · ${plural(p.doencas.length, "doença", "doenças")}`;
}

/** Mantém as zonas pela ordem da silhueta (de cima para baixo). */
export function ordenarZonas<T extends { zona: string }>(zonas: readonly T[]): T[] {
  const indice = (z: string) => {
    const i = (ZONAS as readonly string[]).indexOf(z);
    return i === -1 ? ZONAS.length : i;
  };
  return [...zonas].sort((a, b) => indice(a.zona) - indice(b.zona));
}

/** Grava (ou substitui) a observação de uma zona. */
export function guardarZona(
  zonas: readonly ProblemaFisico[],
  zona: string,
  observacao: string,
): ProblemaFisico[] {
  const texto = observacao.trim();
  return ordenarZonas([
    ...zonas.filter((z) => z.zona !== zona),
    { zona, observacao: texto || null },
  ]);
}

export function removerZona(zonas: readonly ProblemaFisico[], zona: string) {
  return zonas.filter((z) => z.zona !== zona);
}

const SEPARADOR = "; ";
const partes = (texto: string) =>
  texto.split(";").map((p) => p.trim()).filter(Boolean);
const igual = (a: string, b: string) =>
  a.localeCompare(b, "pt-PT", { sensitivity: "base" }) === 0;

export function temSugestao(texto: string, sugestao: string): boolean {
  return partes(texto).some((p) => igual(p, sugestao));
}

/** As etiquetas de sugestão acrescentam ou retiram o termo da observação. */
export function alternarSugestao(texto: string, sugestao: string): string {
  const atuais = partes(texto);
  return temSugestao(texto, sugestao)
    ? atuais.filter((p) => !igual(p, sugestao)).join(SEPARADOR)
    : [...atuais, sugestao].join(SEPARADOR);
}

/** Acrescenta uma doença sem duplicados (ignora maiúsculas e acentos). */
export function adicionarDoenca(doencas: readonly string[], doenca: string): string[] {
  const nome = doenca.trim().replace(/\s+/g, " ");
  if (!nome || doencas.some((d) => igual(d, nome))) return [...doencas];
  return [...doencas, nome];
}

export function payloadDe(r: Rascunho) {
  return {
    nome: r.nome.trim(),
    idade: Number(r.idade.trim()),
    sexo: r.sexo,
    problemasFisicos: r.zonas,
    doencas: r.doencas,
  };
}
