"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useSearchParams } from "next/navigation";
import { separarExercicio } from "@/lib/lume/exercicios";
import { ExercicioCartao } from "./exercicio/exercicio-cartao";

interface Mensagem {
  id: string;
  conteudo: string;
  remetente: "UTILIZADOR" | "ASSISTENTE" | "SISTEMA";
  dataHoraMensagem: string;
}

interface Conversa {
  id: string;
  ativa: boolean;
  pessoaCuidada?: { id: string; nome: string } | null;
  mensagens: Mensagem[];
}

interface PessoaOpcao {
  id: string;
  nome: string;
}

// "" = ainda sem escolha; SEM_PESSOA = «Sem pessoa específica»; caso contrário, o id da pessoa.
const SEM_PESSOA = "nenhuma";

interface RespostaErro {
  error?: string;
}

async function lerResposta<T>(response: Response): Promise<T> {
  const dados = await response.json();

  if (!response.ok) {
    const erro = dados as RespostaErro;

    throw new Error(
      erro.error || "Não foi possível concluir o pedido."
    );
  }

  return dados as T;
}

export function LumeChat() {
    const searchParams = useSearchParams();
    const conversaId = searchParams.get("conversaId");
    const [conversa, setConversa] = useState<Conversa | null>(
        null
    );

  const [mensagem, setMensagem] = useState("");
  // Texto escrito no Início (?mensagem=): fica pronto a enviar, sem envio
  // automático. A rota fica preservada entre navegações (Activity), por isso
  // o valor é aplicado sempre que o parâmetro muda e não só ao montar.
  const mensagemInicial = searchParams.get("mensagem")?.trim() || null;
  const [mensagemAplicada, setMensagemAplicada] = useState<string | null>(null);
  if (mensagemInicial !== mensagemAplicada) {
    setMensagemAplicada(mensagemInicial);
    if (mensagemInicial) setMensagem(mensagemInicial);
  }
  const [aCarregar, setACarregar] = useState(false);
  const [erro, setErro] = useState("");
  const [mostrarApoio, setMostrarApoio] = useState(false);
  // Não persistido: desaparece ao recarregar até à próxima resposta.
  const [modoLimitado, setModoLimitado] = useState(false);
  const [pessoas, setPessoas] = useState<PessoaOpcao[]>([]);
  const [escolha, setEscolha] = useState("");
  const listaRef = useRef<HTMLDivElement>(null);
  // Sem conversaId no URL, procura-se uma conversa ativa recente para retomar.
  const [aProcurarAtiva, setAProcurarAtiva] = useState(() => !conversaId);

  useEffect(() => {
    if (conversaId) return;
    let cancelado = false;

    async function procurarAtiva() {
      try {
        const response = await fetch("/api/chat/conversas/ativa", { cache: "no-store" });
        const dados = await lerResposta<{ conversaId: string | null }>(response);
        // O efeito de conversaId carrega a conversa assim que o URL a tiver.
        if (!cancelado && dados.conversaId) {
          window.history.replaceState(null, "", `?conversaId=${dados.conversaId}`);
        }
      } catch {
        // Sem conversa para retomar, mostra-se o ecrã inicial.
      } finally {
        if (!cancelado) setAProcurarAtiva(false);
      }
    }

    void procurarAtiva();

    return () => {
      cancelado = true;
    };
    // Só ao abrir: depois disso o URL é gerido por iniciarConversa e "Nova conversa".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mantém o fim da conversa visível ao enviar, receber ou abrir uma conversa.
  useEffect(() => {
    const el = listaRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [conversa?.mensagens.length, aCarregar]);

  // Pessoas cuidadas do cuidador: 0 → sem seletor; 1 → pré-selecionada; várias → escolha explícita.
  useEffect(() => {
    let cancelado = false;

    async function carregarPessoas() {
      try {
        const response = await fetch("/api/dependentes", { cache: "no-store" });
        const dados = await lerResposta<{ dependentes: PessoaOpcao[] }>(response);
        if (cancelado) return;
        const lista = dados.dependentes.map(({ id, nome }) => ({ id, nome }));
        setPessoas(lista);
        setEscolha(
          lista.length === 0 ? SEM_PESSOA : lista.length === 1 ? lista[0].id : "",
        );
      } catch {
        // Sem lista, o chat continua a funcionar como conversa sem associação.
        if (!cancelado) setEscolha(SEM_PESSOA);
      }
    }

    void carregarPessoas();

    return () => {
      cancelado = true;
    };
  }, []);


  useEffect(() => {
    if (!conversaId) {
      return;
    }

    let cancelado = false;

    async function recuperarConversa() {
      setACarregar(true);
      setErro("");

      try {
        const response = await fetch(
          `/api/chat/conversas/${encodeURIComponent(conversaId!)}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        const dados = await lerResposta<{
          conversa: Conversa;
        }>(response);

        if (!cancelado) {
          setConversa(dados.conversa);
        }
      } catch (error) {
        if (!cancelado) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível recuperar a conversa."
          );
        }
      } finally {
        if (!cancelado) {
          setACarregar(false);
        }
      }
    }

    void recuperarConversa();

    return () => {
      cancelado = true;
    };
  }, [conversaId]);


  async function iniciarConversa(textoInicial?: string) {
    if (aCarregar || escolha === "") {
      return;
    }

    setACarregar(true);
    setErro("");

    try {
      const response = await fetch("/api/chat/conversas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          escolha === SEM_PESSOA ? {} : { pessoaCuidadaId: escolha },
        ),
      });

      const dados = await lerResposta<{
        conversa: Conversa;
      }>(response);

      setConversa(dados.conversa);
      // Guarda a conversa no URL para sobreviver a um refresh (o efeito de conversaId recupera-a).
      window.history.replaceState(null, "", `?conversaId=${dados.conversa.id}`);

      if (textoInicial) {
        setMensagem(textoInicial);
      }
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível iniciar a conversa."
      );
    } finally {
      setACarregar(false);
    }
  }

  async function enviarMensagem() {
    const texto = mensagem.trim();

    if (!texto || !conversa || aCarregar) {
      return;
    }

    setACarregar(true);
    setErro("");

    // Mostra a mensagem logo; é substituída pela versão do servidor ou removida se falhar.
    const idTemporario = `temp-${Date.now()}`;
    const temporaria: Mensagem = {
      id: idTemporario,
      conteudo: texto,
      remetente: "UTILIZADOR",
      dataHoraMensagem: new Date().toISOString(),
    };
    setConversa({ ...conversa, mensagens: [...conversa.mensagens, temporaria] });
    setMensagem("");

    try {
      const response = await fetch(
        `/api/chat/conversas/${conversa.id}/mensagens`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            conteudo: texto,
          }),
        }
      );

      // 409: a conversa terminou por inatividade; passa a mostrar-se como terminada.
      if (response.status === 409) {
        setConversa((anterior) => (anterior ? { ...anterior, ativa: false } : anterior));
      }

      const dados = await lerResposta<{
        mensagemUtilizador: Mensagem;
        mensagemAssistente: Mensagem;
        acionaEncaminhamento: boolean;
        mecanismo?: "modelo" | "protocolo" | "local";
      }>(response);

      // O protocolo não altera a indicação; só o modelo ou o fallback local.
      if (dados.mecanismo === "local") setModoLimitado(true);
      else if (dados.mecanismo === "modelo") setModoLimitado(false);

      setConversa((anterior) => {
        if (!anterior) {
          return anterior;
        }

        return {
          ...anterior,
          mensagens: [
            ...anterior.mensagens.filter((m) => m.id !== idTemporario),
            dados.mensagemUtilizador,
            dados.mensagemAssistente,
          ],
        };
      });

      if (dados.acionaEncaminhamento) {
        setMostrarApoio(true);
      }
    } catch (error) {
      setConversa((anterior) =>
        anterior
          ? { ...anterior, mensagens: anterior.mensagens.filter((m) => m.id !== idTemporario) }
          : anterior,
      );
      setMensagem(texto);
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar a mensagem."
      );

      // Não reenviar automaticamente:
      // o servidor pode já ter guardado a mensagem.
    } finally {
      setACarregar(false);
    }
  }

  // Acrescenta a resposta que a avaliação de um exercício deixou na conversa (sem duplicar).
  function adicionarMensagem(candidata: unknown) {
    const m = candidata as Partial<Mensagem> | null;
    if (!m || typeof m.id !== "string" || typeof m.conteudo !== "string") {
      return;
    }

    setConversa((anterior) =>
      anterior && !anterior.mensagens.some((x) => x.id === m.id)
        ? { ...anterior, mensagens: [...anterior.mensagens, m as Mensagem] }
        : anterior,
    );
  }

  async function terminarConversa() {
    if (!conversa || aCarregar) {
      return;
    }

    setACarregar(true);
    setErro("");

    try {
      const response = await fetch(
        `/api/chat/conversas/${conversa.id}`,
        {
          method: "PATCH",
        }
      );

      await lerResposta(response);

      setConversa((anterior) =>
        anterior
          ? { ...anterior, ativa: false }
          : anterior
      );
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível terminar a conversa."
      );
    } finally {
      setACarregar(false);
    }
  }

  return (
    <section className="space-y-5">
      {(conversaId || aProcurarAtiva) && !conversa && !erro ? (
        // A recuperar a conversa (do URL ou ativa): evita mostrar por instantes o ecrã inicial.
        <div
          className="space-y-3"
          role="status"
          aria-label="A carregar a conversa"
        >
          <Skeleton className="h-12 w-40" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : !conversa ? (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">
            Como te sentes hoje?
          </h2>

          <p className="text-sm text-muted-foreground">
            Escolhe uma sugestão ou inicia uma conversa
            livre com o Lume.
          </p>

          {mensagem.trim() && (
            <p role="status" className="rounded-xl bg-muted p-3 text-sm">
              A tua mensagem fica pronta a enviar quando iniciares a
              conversa: “{mensagem.trim()}”
            </p>
          )}

          {pessoas.length > 0 && (
            <div className="space-y-2">
              <label
                htmlFor="lume-pessoa"
                className="block text-sm font-medium"
              >
                Sobre quem queres falar?
              </label>
              <select
                id="lume-pessoa"
                value={escolha}
                disabled={aCarregar}
                onChange={(e) => setEscolha(e.target.value)}
                className="w-full rounded-xl border border-border
                           bg-background p-3 text-sm"
              >
                {pessoas.length > 1 && (
                  <option value="" disabled>
                    Escolhe uma opção
                  </option>
                )}
                {pessoas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
                <option value={SEM_PESSOA}>Sem pessoa específica</option>
              </select>
            </div>
          )}

          <div className="space-y-3">
            {[
              "Estou a sentir stress",
              "Sinto-me sozinho",
              "Estou exausto",
            ].map((texto) => (
              <button
                key={texto}
                type="button"
                disabled={aCarregar || escolha === ""}
                onClick={() => iniciarConversa(texto)}
                className="w-full rounded-xl border
                           border-border p-4 text-left
                           transition-colors hover:bg-muted
                           disabled:opacity-50"
              >
                {texto}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={aCarregar || escolha === ""}
            onClick={() => iniciarConversa()}
            className="w-full rounded-xl bg-primary
                       px-4 py-3 font-medium
                       text-primary-foreground
                       disabled:opacity-50"
          >
            {aCarregar
              ? "A iniciar conversa..."
              : "Iniciar conversa livre"}
          </button>

          <Link
            href="/lume/memoria"
            className="block text-center text-sm underline"
          >
            Gerir a memória do Lume
          </Link>
        </div>
      ) : (
        
        <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
            <div
                className="flex h-12 w-12 items-center
                        justify-center rounded-full
                        bg-[#B5D3E0] text-[#304B5A]"
                aria-hidden="true"
            >
                <span className="text-xl font-bold">L</span>
            </div>

            <div>
                <h2 className="text-lg font-semibold">
                Lume
                </h2>

                <p className="text-xs text-muted-foreground">
                O teu espaço de apoio emocional
                </p>

                {conversa.pessoaCuidada && (
                <p className="text-xs text-muted-foreground">
                A falar sobre: {conversa.pessoaCuidada.nome}
                </p>
                )}
            </div>
            </div>

            {conversa.ativa && (
            <button
                type="button"
                disabled={aCarregar}
                onClick={terminarConversa}
                className="rounded-lg border px-3 py-2
                        text-sm disabled:opacity-50"
            >
                Terminar
            </button>
            )}
        </div>


          <div
            ref={listaRef}
            className="max-h-[420px] min-h-48 space-y-3
                       overflow-y-auto rounded-xl border
                       border-border p-4
                       [scrollbar-width:thin]
                       [scrollbar-color:var(--border)_transparent]"
            aria-live="polite"
            aria-relevant="additions"
          >
            {conversa.mensagens.map((item) => {
              const utilizador =
                item.remetente === "UTILIZADOR";
              // Se a resposta do Lume traz um exercício da biblioteca, mostra-o como cartão.
              const { texto, exercicio } = utilizador
                ? { texto: item.conteudo, exercicio: null }
                : separarExercicio(item.conteudo);

              return (
                <div
                  key={item.id}
                  className={
                    utilizador
                      ? "flex justify-end"
                      : "flex justify-start"
                  }
                >
                  <div
                    className={
                    utilizador
                        ? "max-w-[85%] rounded-2xl rounded-br-sm bg-[#B5D3E0] p-4 text-sm leading-relaxed text-[#304B5A] shadow-sm"
                        : "max-w-[85%] rounded-2xl rounded-bl-sm bg-[#304B5A] p-4 text-sm leading-relaxed text-white shadow-sm"
                    }
                  >
                    <p className="mb-1 text-xs font-semibold">
                      {utilizador ? "Tu" : "Lume"}
                    </p>

                    <p className="whitespace-pre-wrap break-words">
                      {texto}
                    </p>

                    {exercicio && (
                      <ExercicioCartao
                        exercicio={exercicio}
                        conversaId={conversa.id}
                        onFeedback={adicionarMensagem}
                      />
                    )}
                  </div>
                </div>
              );
            })}

            {aCarregar && (
              <p className="text-sm text-muted-foreground">
                A processar...
              </p>
            )}
          </div>

          
            {conversa.ativa ? (
            
            <div className="space-y-3">
            <Link
                href={`/lume/micropausa?conversaId=${conversa.id}`}
                className="block w-full rounded-xl border
                        border-primary px-4 py-3
                        text-center font-medium
                        transition-colors hover:bg-muted"
            >
                Fazer uma micropausa de 2 minutos
            </Link>

            {modoLimitado && (
            <p role="status" className="text-xs text-muted-foreground">
                O Lume está com disponibilidade limitada e as respostas
                podem ser mais simples. Se precisares de ajuda urgente,
                usa os contactos de apoio.
            </p>
            )}

            <div className="rounded-2xl border border-[#477C98]/40 bg-background p-2">
                <Textarea
                placeholder="Escreve aqui o que estás a sentir..."
                value={mensagem}
                onChange={(event) =>
                    setMensagem(event.target.value)
                }
                disabled={aCarregar}
                maxLength={2000}
                rows={3}
                aria-label="Mensagem para o Lume"
                className="min-h-24 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
                />

                <div className="flex justify-end px-2 pb-1">
                <span className="text-xs text-muted-foreground">
                    {mensagem.length}/2000
                </span>
                </div>
            </div>

            <button
            type="button"
            onClick={enviarMensagem}
            disabled={!mensagem.trim() || aCarregar}
            className="flex w-full items-center justify-center
                        gap-2 rounded-2xl bg-[#477C98]
                        px-5 py-3 font-semibold text-white
                        shadow-sm transition-all
                        hover:bg-[#304B5A]
                        disabled:cursor-not-allowed
                        disabled:opacity-50"
            >
            <span>
                {aCarregar
                ? "A enviar..."
                : "Enviar mensagem"}
            </span>

            {!aCarregar && (
                <span aria-hidden="true">
                ↗
                </span>
            )}
            </button>

            </div>
            ) : (
            <button
                type="button"
                onClick={() => {
                setConversa(null);
                setMensagem("");
                window.history.replaceState(null, "", window.location.pathname);
                }}
                className="w-full rounded-xl bg-primary
                        px-4 py-3 text-primary-foreground"
            >
                Nova conversa
            </button>
            )}
            </div>
            )}

      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}

      <div className="space-y-2 border-t pt-4">
        <button
          type="button"
          onClick={() => setMostrarApoio(!mostrarApoio)}
          className="text-sm font-medium underline"
        >
          Preciso de apoio agora
        </button>

        {mostrarApoio && (
          <div className="space-y-2 rounded-xl border p-4">
            <p className="text-sm">
              Se estiveres em perigo imediato, contacta
              os serviços de emergência.
            </p>

            <a
              href="tel:112"
              className="block font-semibold underline"
            >
              Emergência — 112
            </a>

            <a
              href="tel:808242424"
              className="block font-semibold underline"
            >
              SNS 24 — 808 24 24 24
            </a>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        O Lume é uma ferramenta de apoio emocional e
        não substitui acompanhamento profissional.
      </p>
    </section>
  );
}
