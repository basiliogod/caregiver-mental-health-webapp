"use client";
import { useState } from "react";
import Link from "next/link";
import { Asset } from "@/components/layout/asset";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { PageHeader } from "@/components/data-display/primitives";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { LOGIN_PATH } from "@/lib/auth-routes";

function LinhaDefinicao({
  href,
  titulo,
  descricao,
}: {
  href: string;
  titulo: string;
  descricao: string;
}) {
  return (
    <Link href={href} className="perfil-cartao perfil-linha">
      <span className="perfil-linha-textos">
        <strong>{titulo}</strong>
        <span>{descricao}</span>
      </span>
      <span className="perfil-seta" aria-hidden="true">
        ›
      </span>
    </Link>
  );
}

/** M0_Perfil: conta, atalhos de dados e ações da sessão. */
export function Profile({ nome }: { nome: string | null }) {
  const [eliminar, setEliminar] = useState(false);
  const [aEliminar, setAEliminar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function eliminarDados() {
    setAEliminar(true);
    setErro(null);
    try {
      const response = await fetch("/api/auth/delete-account", {
        method: "DELETE",
      });
      if (!response.ok) {
        const dados = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(dados?.error ?? "Tenta novamente dentro de momentos.");
      }
      // Navegação completa: a sessão terminou e o estado em memória (rotas
      // preservadas, cache do router) tem de ser descartado.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`${LOGIN_PATH}?conta=eliminada`);
    } catch (error) {
      setErro(error instanceof Error ? error.message : String(error));
      setAEliminar(false);
    }
  }

  return (
    <div className="form-container perfil-stack">
      <PageHeader
        title="O teu perfil"
        description="Informações e preferências da conta."
      />
      <section className="perfil-cartao perfil-utilizador" aria-label="Conta">
        <Asset name="imgAvatarGenerico" />
        <div>
          <h2>{nome?.trim() || "Utilizador"}</h2>
          <p>Conta de cuidador</p>
        </div>
      </section>
      <LinhaDefinicao
        href="/perfil/pessoas"
        titulo="Perfil da pessoa cuidada"
        descricao="Ajuda o Lume a conhecer quem cuidas"
      />
      <LinhaDefinicao
        href="/perfil/historico"
        titulo="Histórico de dados"
        descricao="Gerir conversas e registos"
      />
      <LogoutButton />
      <button
        type="button"
        className="cta cta-danger"
        onClick={() => setEliminar(true)}
      >
        Eliminar todos os meus dados
      </button>
      <ConfirmDialog
        open={eliminar}
        title="Eliminar todos os teus dados?"
        description="A tua conta, conversas, registos, lembretes e pessoas cuidadas serão removidos da base de dados. Esta ação é irreversível."
        confirmLabel="Eliminar"
        busy={aEliminar}
        busyLabel="A eliminar…"
        error={erro}
        onConfirm={eliminarDados}
        onCancel={() => {
          setEliminar(false);
          setErro(null);
        }}
      />
    </div>
  );
}
