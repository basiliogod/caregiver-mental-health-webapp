
"use client";

import { useState } from "react";
import Link from "next/link";
import { Asset } from "@/components/layout/asset";

type Avaliacao = "MELHOR" | "IGUAL" | "PIOR";

interface Adaptacao {
  mensagemLume: string;
  sugerirApoioProfissional: boolean;
}

/** O que a avaliação devolve: a adaptação e a mensagem do Lume que ficou na conversa. */
export interface ResultadoFeedback {
  adaptacao: Adaptacao;
  mensagemAssistente: unknown | null;
}

interface MicropausaFeedbackProps {
  conversaId?: string;
  /** Exercício avaliado; por omissão, a micropausa de respiração da página. */
  titulo?: string;
  duracaoMinutos?: number;
  instrucoes?: string;
  /** «compacta»: sem ligações para outras páginas, para usar dentro do chat. */
  variante?: "pagina" | "compacta";
  /** Variante compacta: chamado ao «Voltar à conversa». */
  onConcluir?: (resultado: ResultadoFeedback) => void;
}

const OPCOES: {
  valor: Avaliacao;
  titulo: string;
  descricao: string;
  icone: string;
}[] = [
  {
    valor: "MELHOR",
    titulo: "Melhor",
    descricao: "Sinto algum alívio",
    icone: "imgMoodIconGood",
  },
  {
    valor: "IGUAL",
    titulo: "Igual",
    descricao: "Sinto-me da mesma forma",
    icone: "imgMoodIconNeutral",
  },
  {
    valor: "PIOR",
    titulo: "Pior",
    descricao: "Sinto-me menos bem",
    icone: "imgMoodIconSad",
  },
];

export function MicropausaFeedback({
  conversaId,
  titulo = "Pausa de respiração guiada",
  duracaoMinutos = 2,
  instrucoes = "Inspirar durante 4 segundos e expirar durante 6 segundos.",
  variante = "pagina",
  onConcluir,
}: MicropausaFeedbackProps) {
  const [avaliacao, setAvaliacao] =
    useState<Avaliacao | null>(null);

  const [adaptacao, setAdaptacao] =
    useState<Adaptacao | null>(null);

  const [mensagemAssistente, setMensagemAssistente] =
    useState<unknown | null>(null);

  const [aGuardar, setAGuardar] = useState(false);
  const [erro, setErro] = useState("");

  async function guardarFeedback(valor: Avaliacao) {
    if (aGuardar || adaptacao) {
      return;
    }

    setAvaliacao(valor);
    setAGuardar(true);
    setErro("");

    try {
      const response = await fetch(
        "/api/chat/micropausa-feedback",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            avaliacaoFinal: valor,
            ...(conversaId ? { conversaId } : {}),
            titulo,
            duracaoMinutos,
            instrucoes,
          }),
        }
      );

      const dados = await response.json();

      if (!response.ok) {
        throw new Error(
          dados.error ||
            "Não foi possível guardar a avaliação."
        );
      }

      setMensagemAssistente(dados.mensagemAssistente ?? null);
      setAdaptacao(dados.adaptacao);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Ocorreu um erro ao guardar a avaliação."
      );
    } finally {
      setAGuardar(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-lg space-y-6 py-4">
      {!adaptacao ? (
        <>
          <div className="space-y-4 text-center">
            <div
              className="mx-auto flex h-16 w-16
                         items-center justify-center
                         rounded-2xl bg-[#B5D3E0]
                         text-3xl text-[#304B5A]"
              aria-hidden="true"
            >
              ♡
            </div>

            <h2 className="text-2xl font-bold">
              Como te sentes agora?
            </h2>

            <p className="text-sm leading-relaxed text-muted-foreground">
              Concluíste a tua micropausa.
              Como te sentes depois deste momento?
            </p>

            <p className="text-xs text-muted-foreground">
              Não há respostas certas ou erradas.
            </p>
          </div>

          <div className="space-y-3">
            {OPCOES.map((opcao) => (
              <button
                key={opcao.valor}
                type="button"
                disabled={aGuardar}
                aria-pressed={avaliacao === opcao.valor}
                onClick={() =>
                  guardarFeedback(opcao.valor)
                }
                className={`flex w-full items-center
                            gap-4 rounded-2xl border
                            p-4 text-left shadow-sm
                            transition-all
                            hover:border-[#477C98]
                            hover:bg-[#477C98]/10
                            disabled:cursor-not-allowed
                            disabled:opacity-60 ${
                              avaliacao === opcao.valor
                                ? "border-[#477C98] bg-[#477C98]/15"
                                : "border-border"
                            }`}
              >
                <span
                  className="flex h-14 w-14 shrink-0
                             items-center justify-center
                             rounded-2xl bg-[#B5D3E0]/20
                             p-1"
                  aria-hidden="true"
                >
                  <Asset
                    name={opcao.icone}
                    className="h-full w-full object-contain"
                  />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold">
                    {opcao.titulo}
                  </span>

                  <span className="mt-1 block text-sm text-muted-foreground">
                    {opcao.descricao}
                  </span>
                </span>

                <span
                  className="text-xl text-[#477C98]"
                  aria-hidden="true"
                >
                  ›
                </span>
              </button>
            ))}
          </div>

          {aGuardar && (
            <p
              role="status"
              className="text-center text-sm text-muted-foreground"
            >
              A guardar a tua avaliação...
            </p>
          )}

          {erro && (
            <div
              role="alert"
              className="space-y-2 rounded-xl
                         border border-destructive/40 p-4"
            >
              <p className="text-sm text-destructive">
                {erro}
              </p>

              <p className="text-xs text-muted-foreground">
                Podes tentar novamente. Se a avaliação
                já tiver sido registada, poderão existir
                registos duplicados.
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-6">
          <div className="space-y-3 text-center">
            <div
              className="mx-auto flex h-16 w-16
                         items-center justify-center
                         rounded-2xl bg-[#B5D3E0]
                         text-3xl text-[#304B5A]"
              aria-hidden="true"
            >
              ♡
            </div>

            <h2 className="text-2xl font-bold">
              Obrigado por partilhares
            </h2>

            <p className="text-sm text-muted-foreground">
              Cada momento de autocuidado conta.
            </p>
          </div>

          <div
            className="space-y-3 rounded-2xl
                       border border-[#477C98]/30
                       bg-[#477C98]/10 p-5"
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center
                           justify-center rounded-full
                           bg-[#B5D3E0] font-bold
                           text-[#304B5A]"
              >
                L
              </div>

              <div>
                <p className="font-semibold">
                  Lume
                </p>

                <p className="text-xs text-muted-foreground">
                  O teu assistente de apoio emocional
                </p>
              </div>
            </div>

            <p
              role="status"
              className="text-sm leading-relaxed"
            >
              {adaptacao.mensagemLume}
            </p>
          </div>

          {adaptacao.sugerirApoioProfissional && (
            <div
              className="space-y-4 rounded-2xl
                         border border-[#477C98]/40 p-5"
            >
              <h3 className="font-semibold">
                Gostarias de procurar apoio?
              </h3>

              <p className="text-sm leading-relaxed text-muted-foreground">
                Não precisas de enfrentar tudo sozinho.
                Podes falar com alguém de confiança
                ou procurar apoio profissional.
              </p>

              <a
                href="tel:808242424"
                className="block rounded-xl border
                           border-[#477C98]/40
                           px-4 py-3 text-center font-medium
                           transition-colors hover:bg-muted"
              >
                SNS 24 — 808 24 24 24
              </a>

              <a
                href="tel:112"
                className="block rounded-xl border
                           border-[#477C98]/40
                           px-4 py-3 text-center font-medium
                           transition-colors hover:bg-muted"
              >
                Emergência — 112
              </a>
            </div>
          )}

          {variante === "compacta" ? (
            <div className="pt-2">
              <button
                type="button"
                onClick={() =>
                  onConcluir?.({ adaptacao, mensagemAssistente })
                }
                className="min-h-12 w-full rounded-2xl
                           bg-[#477C98] px-5 py-4
                           text-center font-semibold text-white
                           transition-colors hover:bg-[#304B5A]"
              >
                Voltar à conversa
              </button>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              <Link
                href={
                  conversaId
                    ? `/lume?conversaId=${encodeURIComponent(conversaId)}`
                    : "/lume"
                }
                className="block rounded-2xl
                           bg-[#477C98] px-5 py-4
                           text-center font-semibold text-white
                           transition-colors hover:bg-[#304B5A]"
              >
                Continuar a conversar com o Lume
              </Link>

              <Link
                href="/bem-estar"
                className="block rounded-2xl
                           border border-[#477C98]/40
                           px-5 py-4 text-center font-medium
                           transition-colors hover:bg-muted"
              >
                Ir para o Bem-estar
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
