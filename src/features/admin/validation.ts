import { CATEGORIAS, type CategoriaRecurso, type Recurso } from "./types";

export interface RecursoFormValues {
  nome: string;
  categoria: CategoriaRecurso | "";
  contactoTelefonico: string;
  horario: string;
  morada: string;
}

export type RecursoFormErrors = Partial<
  Record<keyof RecursoFormValues, string>
>;

export const EMPTY_RECURSO: RecursoFormValues = {
  nome: "",
  categoria: "",
  contactoTelefonico: "",
  horario: "",
  morada: "",
};

const OBRIGATORIO = "Campo obrigatório";

// 9 dígitos nacionais (com indicativo opcional), linhas curtas (112, 144,
// 1411) e linhas europeias de apoio 116 xxx.
const TELEFONE = /^(?:(?:\+|00)351)?[2-9]\d{8}$|^1\d{2,3}$|^116\d{3}$/;

export function isTelefoneValido(value: string): boolean {
  return TELEFONE.test(value.replace(/[\s.\-()]/g, ""));
}

export function validateRecurso(values: RecursoFormValues): RecursoFormErrors {
  const errors: RecursoFormErrors = {};
  const nome = values.nome.trim();
  if (!nome) errors.nome = OBRIGATORIO;
  else if (nome.length < 2) errors.nome = "Indica pelo menos 2 caracteres";

  if (!CATEGORIAS.some((c) => c.value === values.categoria))
    errors.categoria = "Seleciona uma categoria";

  if (!values.contactoTelefonico.trim())
    errors.contactoTelefonico = OBRIGATORIO;
  else if (!isTelefoneValido(values.contactoTelefonico))
    errors.contactoTelefonico = "Número de telefone inválido";

  const horario = values.horario.trim();
  if (!horario) errors.horario = OBRIGATORIO;
  else if (horario.length < 5)
    errors.horario = "Indica o horário (ex.: Seg–Sex · 9h–18h)";

  if (!values.morada.trim()) errors.morada = OBRIGATORIO;
  return errors;
}

/** O horário de atendimento é guardado no campo `descricao` do recurso. */
export function toRecursoPayload(values: RecursoFormValues) {
  return {
    nome: values.nome.trim(),
    categoria: values.categoria,
    contactoTelefonico: values.contactoTelefonico.trim(),
    descricao: values.horario.trim(),
    localizacao: values.morada.trim(),
  };
}

export function fromRecurso(recurso: Recurso): RecursoFormValues {
  return {
    nome: recurso.nome,
    categoria: recurso.categoria,
    contactoTelefonico: recurso.contactoTelefonico,
    horario: recurso.descricao,
    morada: recurso.localizacao ?? "",
  };
}
