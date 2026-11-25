"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Asset } from "@/components/layout/asset";
import { PageHeader } from "@/components/data-display/primitives";
import { Toast, useToast } from "@/components/layout/toast";
import { atualizarLembrete, LembreteError } from "../api";
import { resumoLembrete, type Lembrete } from "../frequencia";
import { AVISOS, type Aviso } from "../avisos";
import { Interruptor } from "./interruptor";

/** M5_Lembretes: lista de lembretes com ativação rápida e acesso à edição. */
export function ReminderList({
  lembretes,
  aviso,
}: {
  lembretes: Lembrete[];
  aviso: Aviso | null;
}) {
  const router = useRouter();
  const { toast, showToast } = useToast();
  // A rota fica preservada (Activity) entre navegações: a lista vem sempre das
  // props do servidor e o estado local guarda só as alterações otimistas do
  // interruptor, descartadas quando chegam dados novos.
  const [local, setLocal] = useState<{
    base: Lembrete[];
    ativo: Record<string, boolean>;
  }>({ base: lembretes, ativo: {} });
  const ativoLocal = local.base === lembretes ? local.ativo : {};
  const items = lembretes.map((lembrete) => ({
    ...lembrete,
    ativo: ativoLocal[lembrete.id] ?? lembrete.ativo,
  }));
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());

  // Mostra o pop-up pedido pelo ecrã anterior e limpa o URL para não o repetir.
  useEffect(() => {
    if (!aviso) return;
    showToast(AVISOS[aviso]);
    router.replace("/lembretes", { scroll: false });
  }, [aviso, router, showToast]);

  async function alternar(lembrete: Lembrete, ativo: boolean) {
    const marcar = (on: boolean) =>
      setPending((atual) => {
        const next = new Set(atual);
        if (on) next.add(lembrete.id);
        else next.delete(lembrete.id);
        return next;
      });
    const definir = (valor: boolean) =>
      setLocal((atual) => ({
        base: lembretes,
        ativo: {
          ...(atual.base === lembretes ? atual.ativo : {}),
          [lembrete.id]: valor,
        },
      }));
    definir(ativo);
    marcar(true);
    try {
      await atualizarLembrete(lembrete.id, {
        descricao: lembrete.descricao,
        ativo,
        frequenciaDias: lembrete.frequenciaDias,
        horarios: lembrete.horarios,
      });
      showToast(ativo ? AVISOS.ativado : AVISOS.pausado);
    } catch (error) {
      definir(!ativo);
      showToast({
        title: "Não foi possível guardar",
        description:
          error instanceof LembreteError
            ? error.message
            : "Tenta novamente dentro de momentos.",
        tone: "error",
      });
    } finally {
      marcar(false);
    }
  }

  return (
    <div className="form-container lembretes-stack">
      <PageHeader
        title="Lembretes"
        description="Gere as tuas pausas e lembretes de bem-estar."
      />
      {items.length ? (
        <ul className="lembretes-lista">
          {items.map((lembrete) => (
            <li key={lembrete.id} className="lembrete-card">
              <div className="lembrete-resumo">
                <span className="lembrete-icone">
                  <Asset name="imgIconeLembrete" />
                </span>
                <div className="lembrete-textos">
                  <h2 id={`lembrete-${lembrete.id}`}>{lembrete.descricao}</h2>
                  <p>{resumoLembrete(lembrete)}</p>
                </div>
                <Interruptor
                  checked={lembrete.ativo}
                  disabled={pending.has(lembrete.id)}
                  label={`${lembrete.ativo ? "Pausar" : "Ativar"} ${lembrete.descricao}`}
                  onCheckedChange={(ativo) => alternar(lembrete, ativo)}
                />
              </div>
              <hr className="lembrete-divisor" />
              <Link
                href={`/lembretes/${lembrete.id}/editar`}
                className="lembrete-editar"
                aria-describedby={`lembrete-${lembrete.id}`}
              >
                Editar lembrete <span aria-hidden="true">›</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="lembrete-card lembrete-vazio">
          <span className="lembrete-icone">
            <Asset name="imgIconeLembrete" />
          </span>
          <h2>Ainda não tens lembretes</h2>
          <p>Cria um lembrete para te lembrares de fazer uma pausa.</p>
        </div>
      )}
      <Link href="/lembretes/novo" className="cta cta-outline cta-lg">
        + Novo lembrete
      </Link>
      <p className="privacy-note">
        Os lembretes são suaves e sem pressão. Podes pausá-los ou alterá-los
        quando quiseres.
      </p>
      <Toast toast={toast} />
    </div>
  );
}
