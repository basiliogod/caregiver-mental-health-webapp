"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/data-display/primitives";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Toast, useToast } from "@/components/layout/toast";
import { eliminarPessoa } from "../api";
import { descricaoPessoa, resumoSaude, type PessoaCuidada } from "../pessoa";

const LISTA = "/perfil/pessoas";

const AVISO_ELIMINADA = {
  title: "Pessoa cuidada eliminada",
  description: "O perfil e os dados de saúde foram eliminados.",
};

/** M0_Pessoa cuidada · Lista. */
export function DependentList({
  pessoas,
  removida,
}: {
  pessoas: PessoaCuidada[];
  removida: boolean;
}) {
  const router = useRouter();
  const { toast, showToast } = useToast();
  // Pessoas eliminadas nesta visita, escondidas até chegarem dados novos.
  const [eliminadas, setEliminadas] = useState<ReadonlySet<string>>(new Set());
  const [alvo, setAlvo] = useState<PessoaCuidada | null>(null);
  const [aEliminar, setAEliminar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const visiveis = pessoas.filter((pessoa) => !eliminadas.has(pessoa.id));

  // Pop-up pedido pelo assistente depois de eliminar; limpa o URL.
  useEffect(() => {
    if (!removida) return;
    showToast(AVISO_ELIMINADA);
    router.replace(LISTA, { scroll: false });
  }, [removida, router, showToast]);

  async function eliminar() {
    if (!alvo) return;
    setAEliminar(true);
    setErro(null);
    try {
      await eliminarPessoa(alvo.id);
      setEliminadas((atual) => new Set([...atual, alvo.id]));
      setAlvo(null);
      showToast(AVISO_ELIMINADA);
      router.refresh();
    } catch (error) {
      setErro(error instanceof Error ? error.message : String(error));
    } finally {
      setAEliminar(false);
    }
  }

  return (
    <div className="form-container pessoas-stack">
      <PageHeader
        title="Pessoa cuidada"
        description="Regista os dados da pessoa de quem cuidas. Ficam guardados na tua conta."
      />
      {visiveis.length ? (
        <ul className="pessoas-lista">
          {visiveis.map((pessoa) => (
            <li key={pessoa.id} className="perfil-cartao pessoa-item">
              <div className="pessoa-item-linha">
                <span className="pessoa-avatar" aria-hidden="true">
                  {pessoa.nome.trim().charAt(0).toLocaleUpperCase("pt-PT")}
                </span>
                <div className="pessoa-item-textos">
                  <h2 id={`pessoa-${pessoa.id}`}>{pessoa.nome}</h2>
                  <p>{descricaoPessoa(pessoa)}</p>
                  <p className="pessoa-item-saude">{resumoSaude(pessoa)}</p>
                </div>
              </div>
              <div className="pessoa-item-acoes">
                <Link
                  href={`${LISTA}/${pessoa.id}/editar`}
                  className="cta cta-outline pessoa-item-botao"
                  aria-describedby={`pessoa-${pessoa.id}`}
                >
                  Editar
                </Link>
                <button
                  type="button"
                  className="cta cta-danger-outline pessoa-item-botao"
                  aria-describedby={`pessoa-${pessoa.id}`}
                  onClick={() => setAlvo(pessoa)}
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="perfil-cartao pessoa-vazio">
          <h2>Ainda não registaste ninguém</h2>
          <p>Adiciona a pessoa de quem cuidas para o Lume a conhecer melhor.</p>
        </div>
      )}
      <aside className="pessoa-aviso" aria-label="Privacidade">
        <span className="pessoa-aviso-icone" aria-hidden="true">
          i
        </span>
        <div>
          <strong>Dados de saúde sensíveis</strong>
          <p>Ficam só na tua conta e podes apagá-los quando quiseres.</p>
        </div>
      </aside>
      <Link href={`${LISTA}/nova`} className="cta cta-lg pessoas-adicionar">
        + Adicionar pessoa cuidada
      </Link>
      <ConfirmDialog
        open={alvo !== null}
        title={`Eliminar ${alvo?.nome ?? "a pessoa cuidada"}?`}
        description="O perfil e os dados de saúde desta pessoa serão eliminados da tua conta. Esta ação é irreversível."
        confirmLabel="Eliminar"
        busyLabel="A eliminar…"
        busy={aEliminar}
        error={erro}
        onConfirm={eliminar}
        onCancel={() => {
          setAlvo(null);
          setErro(null);
        }}
      />
      <Toast toast={toast} />
    </div>
  );
}
