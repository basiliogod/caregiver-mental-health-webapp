"use client";
import { useId } from "react";
import { Asset } from "@/components/layout/asset";

/** Horário escolhido numa lista, com a opção de o remover. */
export function CampoHorario({
  label,
  hora,
  opcoes,
  ocupados,
  onChange,
  onRemover,
}: {
  label: string;
  hora: string;
  opcoes: readonly string[];
  /** Horas já usadas noutras linhas: não podem ser escolhidas outra vez. */
  ocupados: readonly string[];
  onChange: (hora: string) => void;
  onRemover?: () => void;
}) {
  const id = useId();
  return (
    <div className="lembrete-campo">
      <div className="lembrete-campo-topo">
        <label htmlFor={id} className="lembrete-rotulo">
          {label}
        </label>
        {onRemover && (
          <button
            type="button"
            className="lembrete-remover"
            onClick={onRemover}
            aria-label={`Remover ${label.toLowerCase()}`}
          >
            Remover
          </button>
        )}
      </div>
      <div className="lembrete-select">
        <select
          id={id}
          value={hora}
          onChange={(event) => onChange(event.target.value)}
        >
          {opcoes.map((opcao) => (
            <option
              key={opcao}
              value={opcao}
              disabled={ocupados.includes(opcao)}
            >
              {opcao}
            </option>
          ))}
        </select>
        <Asset name="imgIconeChevronBaixo" />
      </div>
    </div>
  );
}
