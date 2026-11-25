"use client";
import { Asset } from "@/components/layout/asset";
import { PageHeader } from "@/components/data-display/primitives";
import { Toast } from "@/components/layout/toast";
import { categoriaLabel, telHref, type RecursoApoio } from "../recursos";
import { useContacto } from "./use-contacto";

/** M4_Detalhe do recurso: informação de contacto, ligar e copiar número. */
export function ResourceDetail({ recurso }: { recurso: RecursoApoio }) {
  const { toast, aLigar, copiar } = useContacto();
  const linhas = [
    { label: "Horário", valor: recurso.horario },
    { label: "Localização", valor: recurso.localizacao },
    { label: "Contacto", valor: recurso.contactoTelefonico },
  ].filter((linha): linha is { label: string; valor: string } =>
    Boolean(linha.valor?.trim()),
  );

  return (
    <div className="form-container recursos-stack">
      <PageHeader title={recurso.nome} />
      <div>
        <span className="recurso-categoria">
          {categoriaLabel(recurso.categoria)}
        </span>
      </div>
      <dl className="recurso-card recurso-info">
        {linhas.map((linha) => (
          <div key={linha.label}>
            <dt>{linha.label}</dt>
            <dd>{linha.valor}</dd>
          </div>
        ))}
      </dl>
      <a
        href={telHref(recurso.contactoTelefonico)}
        className="cta cta-lg recurso-cta"
        onClick={aLigar}
      >
        <Asset name="imgIconeLigarCta" />
        Ligar
      </a>
      <button
        type="button"
        className="cta cta-outline cta-lg"
        onClick={() => copiar(recurso.contactoTelefonico)}
      >
        Copiar número
      </button>
      <Toast toast={toast} />
    </div>
  );
}
