import type { ToastMessage } from "@/components/layout/toast";
import {
  CATEGORIAS,
  categoriaLabel,
  type CategoriaRecurso,
} from "@/features/admin/types";

/** Dados de um recurso de apoio que o cuidador vê no diretório (M4). */
export interface RecursoApoio {
  id: string;
  nome: string;
  categoria: CategoriaRecurso;
  contactoTelefonico: string;
  localizacao: string | null;
  horario: string | null;
}

export type FiltroCategoria = CategoriaRecurso | "TODOS";

/** Categorias com filtro fixo no protótipo ("Resultados de recursos"). */
const FILTROS_BASE: readonly CategoriaRecurso[] = [
  "APOIO_PSICOLOGICO",
  "ASSOCIACAO_CUIDADORES",
  "SERVICO_SOCIAL",
];

/**
 * Filtros a mostrar: "Todos", as três categorias do protótipo e qualquer
 * outra categoria (p. ex. linhas de emergência) que exista no diretório.
 */
export function filtrosDisponiveis(
  recursos: readonly Pick<RecursoApoio, "categoria">[],
): { value: FiltroCategoria; label: string }[] {
  const presentes = new Set(recursos.map((r) => r.categoria));
  return [
    { value: "TODOS", label: "Todos" },
    ...CATEGORIAS.filter(
      (c) => FILTROS_BASE.includes(c.value) || presentes.has(c.value),
    ),
  ];
}

/** Minúsculas e sem acentos, para "domiciliario" encontrar "domiciliário". */
function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-PT")
    .trim();
}

/** Aplica a pesquisa livre e o filtro de categoria do diretório. */
export function filtrarRecursos<T extends RecursoApoio>(
  recursos: readonly T[],
  { pesquisa, categoria }: { pesquisa: string; categoria: FiltroCategoria },
): T[] {
  const termos = normalizar(pesquisa).split(/\s+/).filter(Boolean);
  return recursos.filter((recurso) => {
    if (categoria !== "TODOS" && recurso.categoria !== categoria) return false;
    if (!termos.length) return true;
    const alvo = normalizar(
      [
        recurso.nome,
        categoriaLabel(recurso.categoria),
        recurso.localizacao ?? "",
        recurso.horario ?? "",
        recurso.contactoTelefonico,
      ].join(" "),
    );
    return termos.every((termo) => alvo.includes(termo));
  });
}

/** "Apoio psicológico · Nacional" — categoria e localização do cartão. */
export function subtituloRecurso(
  recurso: Pick<RecursoApoio, "categoria" | "localizacao">,
): string {
  const categoria = categoriaLabel(recurso.categoria);
  return recurso.localizacao ? `${categoria} · ${recurso.localizacao}` : categoria;
}

/** Ligação `tel:` sem espaços nem separadores (mantém o "+" internacional). */
export function telHref(numero: string): string {
  const limpo = numero.trim().replace(/[^\d+]/g, "");
  return `tel:${limpo.replace(/(?!^)\+/g, "")}`;
}

/** Pop-ups do ciclo de contacto com um recurso. */
export const AVISOS_RECURSO = {
  aLigar: { title: "A ligar…", description: "A iniciar a chamada." },
  copiado: {
    title: "Número copiado",
    description: "O contacto está na área de transferência.",
  },
  falhaCopiar: {
    title: "Não foi possível copiar",
    description: "Copia o número manualmente a partir do contacto.",
    tone: "error",
  },
} satisfies Record<string, ToastMessage>;

export { categoriaLabel };
