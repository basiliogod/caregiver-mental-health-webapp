"use client";
import { useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Asset } from "@/components/layout/asset";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { PageHeader } from "@/components/data-display/primitives";
import { Toast, useToast } from "@/components/layout/toast";
import type { ItemHistorico } from "../historico";

type Tipo = "conversas" | "registos";

const TIPOS: Record<
  Tipo,
  {
    rotulo: string;
    api: string;
    um: { titulo: string; descricao: string; apagado: string };
    todos: { descricao: string; apagado: string };
    vazio: string;
  }
> = {
  conversas: {
    rotulo: "Conversas",
    api: "/api/chat/conversas",
    um: {
      titulo: "Apagar esta conversa?",
      descricao:
        "A conversa e as suas mensagens serão removidas da base de dados. Esta ação é irreversível.",
      apagado: "Conversa apagada",
    },
    todos: {
      descricao:
        "Todas as conversas com o Lume serão removidas da base de dados. Esta ação é irreversível.",
      apagado: "Conversas apagadas",
    },
    vazio: "Ainda não tens conversas com o Lume.",
  },
  registos: {
    rotulo: "Registos de ânimo",
    api: "/api/humor",
    um: {
      titulo: "Apagar este registo?",
      descricao:
        "O registo de ânimo será removido da base de dados. Esta ação é irreversível.",
      apagado: "Registo apagado",
    },
    todos: {
      descricao:
        "Todos os registos de ânimo serão removidos da base de dados. Esta ação é irreversível.",
      apagado: "Registos apagados",
    },
    vazio: "Ainda não tens registos de ânimo.",
  },
};
const ORDEM: readonly Tipo[] = ["conversas", "registos"];

/** Pedido de alvo da confirmação: um item ou todo o histórico do separador. */
type Alvo = { tipo: Tipo; item: ItemHistorico | null };

/** M0_Histórico de dados: ver e apagar conversas e registos de ânimo. */
export function DataHistory({
  conversas,
  registos,
}: {
  conversas: ItemHistorico[];
  registos: ItemHistorico[];
}) {
  const router = useRouter();
  const { toast, showToast } = useToast();
  const [tipo, setTipo] = useState<Tipo>("conversas");
  // Itens apagados nesta visita, escondidos até chegarem dados novos.
  const [apagados, setApagados] = useState<ReadonlySet<string>>(new Set());
  const [alvo, setAlvo] = useState<Alvo | null>(null);
  const [aApagar, setAApagar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const listas = { conversas, registos };
  const visiveis = listas[tipo].filter((item) => !apagados.has(item.id));
  const config = TIPOS[tipo];

  function teclas(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const seguinte = ORDEM[(ORDEM.indexOf(tipo) + 1) % ORDEM.length];
    setTipo(seguinte);
    document.getElementById(`historico-tab-${seguinte}`)?.focus();
  }

  async function apagar() {
    if (!alvo) return;
    const { tipo: t, item } = alvo;
    setAApagar(true);
    setErro(null);
    try {
      const response = await fetch(
        item ? `${TIPOS[t].api}/${item.id}` : TIPOS[t].api,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const dados = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(dados?.error ?? "Tenta novamente dentro de momentos.");
      }
      const ids = item ? [item.id] : listas[t].map((i) => i.id);
      setApagados((atual) => new Set([...atual, ...ids]));
      setAlvo(null);
      showToast({
        title: item ? TIPOS[t].um.apagado : TIPOS[t].todos.apagado,
        description: "Os dados foram removidos da base de dados.",
      });
      router.refresh();
    } catch (error) {
      setErro(error instanceof Error ? error.message : String(error));
    } finally {
      setAApagar(false);
    }
  }

  return (
    <div className="form-container historico-stack">
      <PageHeader
        title="Histórico de dados"
        description="Os teus dados são só teus. Podes apagá-los quando quiseres."
      />
      <div className="historico-tipos" role="tablist" aria-label="Tipo de dados">
        {ORDEM.map((t) => (
          <button
            key={t}
            id={`historico-tab-${t}`}
            type="button"
            role="tab"
            aria-selected={tipo === t}
            aria-controls="historico-painel"
            tabIndex={tipo === t ? 0 : -1}
            onClick={() => setTipo(t)}
            onKeyDown={teclas}
          >
            {TIPOS[t].rotulo}
          </button>
        ))}
      </div>
      <div
        id="historico-painel"
        role="tabpanel"
        aria-labelledby={`historico-tab-${tipo}`}
        className="historico-painel"
      >
        {visiveis.length ? (
          <ul className="historico-lista">
            {visiveis.map((item) => (
              <li key={item.id} className="historico-item">
                <div className="historico-textos">
                  <span>{item.quando}</span>
                  <strong>{item.titulo}</strong>
                </div>
                <button
                  type="button"
                  className="historico-apagar"
                  aria-label={`Apagar ${item.titulo} (${item.quando})`}
                  onClick={() => setAlvo({ tipo, item })}
                >
                  <Asset name="imgIconeApagar" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="historico-vazio">{config.vazio}</p>
        )}
        {visiveis.length > 0 && (
          <button
            type="button"
            className="cta cta-danger"
            onClick={() => setAlvo({ tipo, item: null })}
          >
            Limpar todo o histórico
          </button>
        )}
      </div>
      <ConfirmDialog
        open={alvo !== null}
        title={alvo?.item ? TIPOS[alvo.tipo].um.titulo : "Apagar todo o histórico?"}
        description={
          alvo
            ? alvo.item
              ? TIPOS[alvo.tipo].um.descricao
              : TIPOS[alvo.tipo].todos.descricao
            : ""
        }
        confirmLabel="Apagar"
        busy={aApagar}
        busyLabel="A apagar…"
        error={erro}
        onConfirm={apagar}
        onCancel={() => {
          setAlvo(null);
          setErro(null);
        }}
      />
      <Toast toast={toast} />
    </div>
  );
}
