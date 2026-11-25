"use client";
import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { Asset } from "@/components/layout/asset";
import { PageHeader } from "@/components/data-display/primitives";
import { Input } from "@/components/ui/input";
import { Toast } from "@/components/layout/toast";
import {
  filtrarRecursos,
  filtrosDisponiveis,
  subtituloRecurso,
  telHref,
  type FiltroCategoria,
  type RecursoApoio,
} from "../recursos";
import { useContacto } from "./use-contacto";

/** M4_Recursos e rede de apoio: pesquisa, filtros por categoria e lista. */
export function ResourceDirectory({
  recursos,
}: {
  recursos: RecursoApoio[];
}) {
  const [pesquisa, setPesquisa] = useState("");
  const [categoria, setCategoria] = useState<FiltroCategoria>("TODOS");
  const pesquisaAdiada = useDeferredValue(pesquisa);
  const { toast, aLigar } = useContacto();

  const filtros = filtrosDisponiveis(recursos);
  const visiveis = filtrarRecursos(recursos, {
    pesquisa: pesquisaAdiada,
    categoria,
  });
  const filtrado = pesquisa.trim() !== "" || categoria !== "TODOS";

  return (
    <div className="form-container recursos-stack">
      <PageHeader
        title="Recursos e rede de apoio"
        description="Serviços e associações que te podem ajudar."
      />
      <label className="search-field">
        <span aria-hidden="true" className="search-glyph">
          ⌕
        </span>
        <span className="sr-only">Pesquisar serviços e associações</span>
        <Input
          type="search"
          value={pesquisa}
          onChange={(event) => setPesquisa(event.target.value)}
          placeholder="Pesquisar serviços e associações"
          autoComplete="off"
          enterKeyHint="search"
        />
      </label>
      <div className="recursos-resultados">
        <div
          className="chip-row"
          role="group"
          aria-label="Filtrar por categoria"
        >
          {filtros.map((filtro) => (
            <button
              key={filtro.value}
              type="button"
              className="filter-chip"
              aria-pressed={categoria === filtro.value}
              onClick={() => setCategoria(filtro.value)}
            >
              {filtro.label}
            </button>
          ))}
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {filtrado ? resultados(visiveis.length) : ""}
        </p>
        {visiveis.length ? (
          <ul className="recursos-lista">
            {visiveis.map((recurso) => (
              <li key={recurso.id} className="recurso-card">
                <Link
                  href={`/recursos/${recurso.id}`}
                  className="recurso-link"
                >
                  <h2>{recurso.nome}</h2>
                  <p className="recurso-subtitulo">
                    {subtituloRecurso(recurso)}
                  </p>
                  {recurso.horario && (
                    <p className="recurso-horario">{recurso.horario}</p>
                  )}
                </Link>
                <a
                  href={telHref(recurso.contactoTelefonico)}
                  className="recurso-ligar"
                  aria-label={`Ligar para ${recurso.nome}`}
                  onClick={aLigar}
                >
                  <Asset name="imgIconeLigar" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <div className="recurso-card recurso-vazio" role="note">
            <h2>
              {recursos.length
                ? "Nenhum recurso encontrado"
                : "Ainda não há recursos disponíveis"}
            </h2>
            <p>
              {recursos.length
                ? "Experimenta outra pesquisa ou escolhe outra categoria."
                : "Os serviços e associações de apoio vão aparecer aqui."}
            </p>
            {filtrado && (
              <button
                type="button"
                className="cta cta-outline cta-sm"
                onClick={() => {
                  setPesquisa("");
                  setCategoria("TODOS");
                }}
              >
                Limpar pesquisa e filtros
              </button>
            )}
          </div>
        )}
      </div>
      <Toast toast={toast} />
    </div>
  );
}

function resultados(total: number) {
  if (total === 0) return "Nenhum recurso encontrado.";
  return total === 1 ? "1 recurso encontrado." : `${total} recursos encontrados.`;
}
