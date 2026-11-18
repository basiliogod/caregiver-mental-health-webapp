"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Asset } from "@/components/layout/asset";
import { DataState, PageHeader } from "@/components/data-display/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, useApi, type ApiError } from "../api";
import { CATEGORIAS, type CategoriaRecurso, type Recurso } from "../types";
import {
  EMPTY_RECURSO,
  fromRecurso,
  toRecursoPayload,
  validateRecurso,
  type RecursoFormErrors,
  type RecursoFormValues,
} from "../validation";
import { useAdmin } from "./admin-shell";

const LIST = "/admin/recursos";
const ORDER: readonly (keyof RecursoFormValues)[] = [
  "nome",
  "categoria",
  "contactoTelefonico",
  "horario",
  "morada",
];

export function ResourceCreate() {
  return <ResourceForm initial={EMPTY_RECURSO} />;
}

export function ResourceEdit({ id }: { id: string }) {
  const recurso = useApi<{ recurso: Recurso }>(`/api/recursos/${id}`);
  if (recurso.loading) return <DataState state="loading" />;
  if (recurso.error || !recurso.data)
    return (
      <div className="page-stack admin-stack form-container">
        <DataState
          state="error"
          description={
            recurso.error?.message ?? "Não foi possível carregar o recurso."
          }
          onRetry={recurso.error?.status === 404 ? undefined : recurso.refresh}
        />
        <Link href={LIST} className="cta cta-outline cta-lg">
          Voltar aos recursos
        </Link>
      </div>
    );
  const initial = fromRecurso(recurso.data.recurso);
  // A chave reinicia o formulário quando o recurso muda no servidor, mas
  // mantém um rascunho por guardar ao sair e voltar a esta página.
  return (
    <ResourceForm key={JSON.stringify(initial)} id={id} initial={initial} />
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: (props: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
    "aria-required": true;
  }) => ReactNode;
}) {
  const id = useId();
  const errorId = `${id}-erro`;
  return (
    <div className="admin-field">
      <label htmlFor={id}>{label} *</label>
      {children({
        id,
        "aria-invalid": !!error,
        "aria-describedby": error ? errorId : undefined,
        "aria-required": true,
      })}
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

function ResourceForm({
  id,
  initial,
}: {
  id?: string;
  initial: RecursoFormValues;
}) {
  const router = useRouter();
  const { showToast } = useAdmin();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Os erros só aparecem depois da primeira tentativa de guardar.
  const errors: RecursoFormErrors = submitted ? validateRecurso(values) : {};
  const invalid = Object.keys(errors).length > 0;

  function set<K extends keyof RecursoFormValues>(
    key: K,
    value: RecursoFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setServerError(null);
    const found = validateRecurso(values);
    const first = ORDER.find((key) => found[key]);
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setSaving(true);
    try {
      await api(id ? `/api/recursos/${id}` : "/api/recursos", {
        method: id ? "PUT" : "POST",
        body: toRecursoPayload(values),
      });
      showToast({
        title: "Recurso guardado",
        description: "O diretório foi atualizado.",
      });
      // O Next.js preserva esta página escondida depois de navegar: repõe o
      // formulário para que a próxima visita não mostre os dados já guardados.
      setValues(initial);
      setSubmitted(false);
      router.push(LIST);
    } catch (error) {
      setServerError((error as ApiError).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      ref={form}
      className="page-stack admin-form form-container"
      onSubmit={submit}
      noValidate
    >
      <PageHeader
        title={id ? "Editar recurso" : "Novo recurso"}
        description="Os campos assinalados com * são obrigatórios."
      />
      {(invalid || serverError) && (
        <p className="banner error compact" role="alert">
          {invalid
            ? "Corrige os campos assinalados antes de guardar."
            : serverError}
        </p>
      )}
      <Field label="Nome da entidade" error={errors.nome}>
        {(field) => (
          <Input
            {...field}
            name="nome"
            value={values.nome}
            onChange={(event) => set("nome", event.target.value)}
            autoComplete="organization"
          />
        )}
      </Field>
      <Field label="Área de intervenção" error={errors.categoria}>
        {(field) => (
          <div className="admin-select">
            <select
              {...field}
              name="categoria"
              value={values.categoria}
              data-placeholder={values.categoria === "" || undefined}
              onChange={(event) =>
                set("categoria", event.target.value as CategoriaRecurso | "")
              }
            >
              <option value="" disabled>
                Selecionar categoria
              </option>
              {CATEGORIAS.map((categoria) => (
                <option key={categoria.value} value={categoria.value}>
                  {categoria.label}
                </option>
              ))}
            </select>
            <Asset name="imgIconeChevronBaixo" className="header-asset" />
          </div>
        )}
      </Field>
      <Field label="Contacto telefónico" error={errors.contactoTelefonico}>
        {(field) => (
          <Input
            {...field}
            name="contactoTelefonico"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={values.contactoTelefonico}
            onChange={(event) => set("contactoTelefonico", event.target.value)}
          />
        )}
      </Field>
      <Field label="Horário" error={errors.horario}>
        {(field) => (
          <Input
            {...field}
            name="horario"
            placeholder="Ex.: Seg–Sex · 9h–18h"
            value={values.horario}
            onChange={(event) => set("horario", event.target.value)}
          />
        )}
      </Field>
      <Field label="Morada" error={errors.morada}>
        {(field) => (
          <Input
            {...field}
            name="morada"
            autoComplete="street-address"
            value={values.morada}
            onChange={(event) => set("morada", event.target.value)}
          />
        )}
      </Field>
      <Button type="submit" className="cta cta-lg" disabled={saving}>
        {saving ? "A guardar…" : "Guardar recurso"}
      </Button>
      <Link href={LIST} className="cta cta-outline cta-lg">
        Cancelar
      </Link>
    </form>
  );
}
