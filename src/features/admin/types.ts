export type CategoriaRecurso =
  | "APOIO_PSICOLOGICO"
  | "ASSOCIACAO_CUIDADORES"
  | "SERVICO_SOCIAL"
  | "LINHA_EMERGENCIA";

export type EstadoAcompanhamento =
  "PENDENTE" | "CONTACTADO" | "EM_ACOMPANHAMENTO" | "RESOLVIDO";

export type NivelRisco = "RISCO_ALTO" | "RISCO_MEDIO";

export type FiltroRisco = "por_contactar" | "contactados" | "todos";

export interface Recurso {
  id: string;
  nome: string;
  categoria: CategoriaRecurso;
  contactoTelefonico: string;
  localizacao: string | null;
  descricao: string;
  gratuito: boolean;
}

export interface AlertaResumo {
  id: string;
  dataDetecao: string;
  motivoAlerta: string;
  estado: EstadoAcompanhamento;
  notaInterna: string | null;
  nivelRisco: NivelRisco;
  cuidador: {
    id: string;
    pseudonimo: string;
    contactoOfuscado: string;
    ultimoRegistoEm: string | null;
  };
}

export interface ListaAlertas {
  totalPorContactar: number;
  totalAlertas: number;
  alertas: AlertaResumo[];
}

export interface PontoEvolucao {
  data: string;
  humor: number;
  stress: number;
}

export interface AlertaDetalhe {
  id: string;
  dataDetecao: string;
  motivos: string[];
  estado: EstadoAcompanhamento;
  notaInterna: string | null;
  nivelRisco: NivelRisco;
  cuidador: {
    id: string;
    pseudonimo: string;
    contactoOfuscado: string;
    contactoEmail: string;
  };
  evolucao14Dias: PontoEvolucao[];
}

/** Rótulos do protótipo para as categorias guardadas na base de dados. */
export const CATEGORIAS: readonly { value: CategoriaRecurso; label: string }[] =
  [
    { value: "APOIO_PSICOLOGICO", label: "Apoio psicológico" },
    { value: "ASSOCIACAO_CUIDADORES", label: "Associações locais" },
    { value: "SERVICO_SOCIAL", label: "Apoio domiciliário" },
    { value: "LINHA_EMERGENCIA", label: "Linhas de emergência" },
  ];

export function categoriaLabel(categoria: CategoriaRecurso): string {
  return CATEGORIAS.find((c) => c.value === categoria)?.label ?? categoria;
}

export const FILTROS_RISCO: readonly { value: FiltroRisco; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "por_contactar", label: "Por contactar" },
  { value: "contactados", label: "Contactados" },
];
