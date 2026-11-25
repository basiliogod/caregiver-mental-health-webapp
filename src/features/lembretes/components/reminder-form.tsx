"use client";
import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { PageHeader } from "@/components/data-display/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  atualizarLembrete,
  criarLembrete,
  eliminarLembrete,
  LembreteError,
} from "../api";
import {
  DESCRICAO_PREDEFINIDA,
  DIAS_SEMANA,
  diasDe,
  FREQUENCIAS,
  frequenciaDe,
  resumoLembrete,
  HORARIO_PREDEFINIDO,
  MAX_HORARIOS,
  MAX_NOME,
  novoHorario,
  opcoesHorario,
  type Frequencia,
  type Lembrete,
} from "../frequencia";
import type { Aviso } from "../avisos";
import { CampoHorario } from "./campo-horario";
import { Interruptor } from "./interruptor";

/** Uma linha de horário; o `id` mantém a identidade ao remover linhas. */
interface LinhaHorario {
  id: number;
  hora: string;
}

let sequencia = 0;
const linhas = (horas: readonly string[]): LinhaHorario[] =>
  horas.map((hora) => ({ id: ++sequencia, hora }));

interface Erros {
  dias?: string;
  geral?: string;
}

/**
 * M5_Criar lembrete / M5_Editar lembrete. Sem `lembrete` cria um novo; com
 * `lembrete` edita-o e permite eliminá-lo. Ao guardar volta à lista, que
 * mostra o pop-up "Lembretes guardados".
 */
export function ReminderForm({ lembrete }: { lembrete?: Lembrete }) {
  const router = useRouter();
  const id = useId();
  const editar = !!lembrete;
  const inicial = valoresIniciais(lembrete);

  const [nome, setNome] = useState(inicial.nome);
  const [ativo, setAtivo] = useState(inicial.ativo);
  const [frequencia, setFrequencia] = useState<Frequencia>(inicial.frequencia);
  const [dias, setDias] = useState<number[]>(inicial.dias);
  const [horarios, setHorarios] = useState(() => linhas(inicial.horarios));
  const [erros, setErros] = useState<Erros>({});
  const [saving, setSaving] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // O lembrete tal como está definido no ecrã: é o que o cartão mostra e o que
  // se guarda.
  const dados = {
    descricao: nome.trim() || DESCRICAO_PREDEFINIDA,
    ativo,
    frequenciaDias: diasDe(frequencia, dias),
    horarios: [...new Set(horarios.map((linha) => linha.hora))].sort(),
  };

  // Horários guardados fora da grelha de meia hora continuam disponíveis.
  const opcoes = opcoesHorario(lembrete?.horarios);

  /**
   * A rota fica preservada (Activity) depois de sair: repõe o formulário
   * antes de voltar à lista para que a próxima visita comece limpa.
   */
  function voltar(aviso: Aviso) {
    setNome(inicial.nome);
    setAtivo(inicial.ativo);
    setFrequencia(inicial.frequencia);
    setDias(inicial.dias);
    setHorarios(linhas(inicial.horarios));
    setErros({});
    setSaving(false);
    setConfirmar(false);
    setDeleting(false);
    router.push(`/lembretes?aviso=${aviso}`);
  }

  function validar(): Erros {
    const next: Erros = {};
    if (frequencia === "personalizada" && !dias.length)
      next.dias = "Escolhe pelo menos um dia.";
    return next;
  }

  async function guardar(event: FormEvent) {
    event.preventDefault();
    const next = validar();
    setErros(next);
    if (next.dias) return;
    setSaving(true);
    try {
      if (lembrete) await atualizarLembrete(lembrete.id, dados);
      else await criarLembrete(dados);
      voltar("guardado");
    } catch (error) {
      setErros({
        geral:
          error instanceof LembreteError
            ? error.message
            : "Não foi possível guardar. Tenta novamente.",
      });
      setSaving(false);
    }
  }

  async function eliminar() {
    if (!lembrete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await eliminarLembrete(lembrete.id);
      voltar("eliminado");
    } catch (error) {
      setDeleteError(
        error instanceof LembreteError
          ? error.message
          : "Não foi possível eliminar. Tenta novamente.",
      );
      setDeleting(false);
    }
  }

  function definirHora(id: number, hora: string) {
    setHorarios((atual) =>
      atual.map((linha) => (linha.id === id ? { ...linha, hora } : linha)),
    );
  }

  function adicionarHorario() {
    setHorarios((atual) =>
      atual.length >= MAX_HORARIOS
        ? atual
        : [...atual, ...linhas([novoHorario(atual.map((l) => l.hora))])],
    );
  }

  function removerHorario(id: number) {
    setHorarios((atual) =>
      atual.length > 1 ? atual.filter((linha) => linha.id !== id) : atual,
    );
  }

  function alternarDia(dia: number) {
    setDias((atual) =>
      atual.includes(dia) ? atual.filter((d) => d !== dia) : [...atual, dia],
    );
    setErros((atual) => ({ ...atual, dias: undefined }));
  }

  return (
    <form
      className="form-container lembretes-stack"
      onSubmit={guardar}
      noValidate
    >
      <PageHeader
        title={editar ? "Editar lembrete" : "Novo lembrete"}
        description={
          editar
            ? "Altera o nome, a frequência e os horários da pausa."
            : "Define quando queres uma pausa suave."
        }
      />

      <div className="lembrete-card lembrete-resumo">
        <div className="lembrete-textos">
          <h2>{dados.descricao}</h2>
          <p>{resumoLembrete(dados)}</p>
        </div>
        <Interruptor
          checked={ativo}
          onCheckedChange={setAtivo}
          label="Ativar lembretes"
        />
      </div>

      <div className="lembrete-nome">
        <label htmlFor={`${id}-nome`} className="lembrete-seccao">
          Nome do lembrete
        </label>
        <Input
          id={`${id}-nome`}
          value={nome}
          onChange={(event) => setNome(event.target.value)}
          maxLength={MAX_NOME}
          placeholder={DESCRICAO_PREDEFINIDA}
          autoComplete="off"
          enterKeyHint="done"
          aria-describedby={`${id}-nome-ajuda`}
        />
        <p id={`${id}-nome-ajuda`} className="caption">
          Se ficar em branco, o nome é «{DESCRICAO_PREDEFINIDA}».
        </p>
      </div>

      <fieldset className="lembrete-fieldset">
        <legend className="lembrete-seccao">Frequência</legend>
        <div className="lembrete-card lembrete-frequencia">
          <RadioGroup
            value={frequencia}
            onValueChange={(value) => {
              setFrequencia(value as Frequencia);
              setErros((atual) => ({ ...atual, dias: undefined }));
            }}
            className="lembrete-opcoes"
            aria-label="Frequência"
          >
            {FREQUENCIAS.map((opcao) => (
              <label key={opcao.value} className="lembrete-opcao">
                <RadioGroupItem value={opcao.value} className="radio-cqc" />
                <span>{opcao.label}</span>
              </label>
            ))}
          </RadioGroup>
          {frequencia === "personalizada" && (
            <div className="lembrete-dias">
              <p id={`${id}-dias`} className="lembrete-rotulo">
                Dias da semana
              </p>
              <div
                className="chip-row"
                role="group"
                aria-labelledby={`${id}-dias`}
                aria-describedby={erros.dias ? `${id}-dias-erro` : undefined}
              >
                {DIAS_SEMANA.map(({ dia, curto, nome }) => (
                  <button
                    key={dia}
                    type="button"
                    className="filter-chip lembrete-dia"
                    aria-pressed={dias.includes(dia)}
                    aria-label={nome}
                    onClick={() => alternarDia(dia)}
                  >
                    {curto}
                  </button>
                ))}
              </div>
              {erros.dias && (
                <p id={`${id}-dias-erro`} className="field-error" role="alert">
                  {erros.dias}
                </p>
              )}
            </div>
          )}
        </div>
      </fieldset>

      <fieldset className="lembrete-fieldset">
        <legend className="lembrete-seccao">Horários</legend>
        <div className="lembrete-horarios">
          {horarios.map((linha, index) => (
            <CampoHorario
              key={linha.id}
              label={`Horário ${index + 1}`}
              hora={linha.hora}
              opcoes={opcoes}
              ocupados={horarios
                .filter((outra) => outra.id !== linha.id)
                .map((outra) => outra.hora)}
              onChange={(hora) => definirHora(linha.id, hora)}
              onRemover={
                horarios.length > 1 ? () => removerHorario(linha.id) : undefined
              }
            />
          ))}
        </div>
        {horarios.length < MAX_HORARIOS ? (
          <Button
            type="button"
            className="cta cta-outline cta-md lembrete-adicionar"
            onClick={adicionarHorario}
          >
            + Adicionar horário
          </Button>
        ) : (
          <p className="caption lembrete-adicionar" role="status">
            Atingiste o máximo de {MAX_HORARIOS} horários.
          </p>
        )}
      </fieldset>

      {erros.geral && (
        <p className="banner error compact" role="alert">
          {erros.geral}
        </p>
      )}

      <Button type="submit" className="cta cta-lg" disabled={saving}>
        {saving ? "A guardar…" : editar ? "Guardar alterações" : "Guardar"}
      </Button>
      {editar && (
        <Button
          type="button"
          className="cta cta-danger-outline cta-lg"
          disabled={saving}
          onClick={() => {
            setDeleteError(null);
            setConfirmar(true);
          }}
        >
          Eliminar lembrete
        </Button>
      )}

      <ConfirmDialog
        open={confirmar}
        title="Eliminar este lembrete?"
        description="Deixas de receber esta pausa. Podes criar um novo lembrete quando quiseres."
        confirmLabel="Eliminar"
        busyLabel="A eliminar…"
        busy={deleting}
        error={deleteError}
        onConfirm={eliminar}
        onCancel={() => setConfirmar(false)}
      />
    </form>
  );
}

function valoresIniciais(lembrete?: Lembrete) {
  const frequencia = lembrete
    ? frequenciaDe(lembrete.frequenciaDias)
    : "diaria";
  return {
    nome: lembrete?.descricao ?? "",
    ativo: lembrete?.ativo ?? true,
    frequencia,
    dias: frequencia === "personalizada" ? lembrete!.frequenciaDias : [],
    // Cada lembrete começa com um horário: as 09:00.
    horarios: lembrete?.horarios.length
      ? [...lembrete.horarios].sort()
      : [HORARIO_PREDEFINIDO],
  };
}
