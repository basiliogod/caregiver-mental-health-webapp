"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Categoria =
  | "PREFERENCIA"
  | "RECUSA"
  | "ESTRATEGIA_UTIL"
  | "ESTRATEGIA_NAO_UTIL"
  | "FACTO_PRATICO"
  | "ASSUNTO_EM_ABERTO";

interface Memoria {
  id: string;
  categoria: Categoria;
  texto: string;
  origem: "EXTRAIDA" | "EDITADA";
  expiraEm: string;
  pessoaCuidada: { nome: string } | null;
}

interface Estado {
  ativa: boolean;
  limite: number;
  retencaoDias: number;
  memorias: Memoria[];
}

const ROTULOS: Record<Categoria, string> = {
  PREFERENCIA: "Preferência",
  RECUSA: "Algo que não queres",
  ESTRATEGIA_UTIL: "Ajudou",
  ESTRATEGIA_NAO_UTIL: "Não ajudou",
  FACTO_PRATICO: "Facto prático",
  ASSUNTO_EM_ABERTO: "Assunto em aberto",
};

async function pedir<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  const dados = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      (dados as { error?: string }).error || "Não foi possível concluir o pedido.",
    );
  }
  return dados as T;
}

const JSON_HEADERS = { "Content-Type": "application/json" };

export function MemoriaGestao() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [aEditar, setAEditar] = useState<string | null>(null);
  const [textoEdicao, setTextoEdicao] = useState("");

  const carregar = useCallback(async () => {
    try {
      setEstado(await pedir<Estado>("/api/chat/memoria"));
      setErro("");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar a memória.");
    }
  }, []);

  useEffect(() => {
    let cancelado = false;
    pedir<Estado>("/api/chat/memoria")
      .then((dados) => {
        if (!cancelado) setEstado(dados);
      })
      .catch((e) => {
        if (!cancelado) {
          setErro(e instanceof Error ? e.message : "Não foi possível carregar a memória.");
        }
      });
    return () => {
      cancelado = true;
    };
  }, []);

  async function executar(acao: () => Promise<unknown>) {
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    try {
      await acao();
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir o pedido.");
    } finally {
      setOcupado(false);
    }
  }

  const alternar = (ativa: boolean) =>
    executar(() =>
      pedir("/api/chat/memoria/preferencias", {
        method: "PUT",
        headers: JSON_HEADERS,
        body: JSON.stringify({ ativa }),
      }),
    );

  const guardarEdicao = (id: string) =>
    executar(async () => {
      await pedir(`/api/chat/memoria/${id}`, {
        method: "PATCH",
        headers: JSON_HEADERS,
        body: JSON.stringify({ texto: textoEdicao }),
      });
      setAEditar(null);
    });

  const apagar = (id: string) =>
    executar(() => pedir(`/api/chat/memoria/${id}`, { method: "DELETE" }));

  const apagarTudo = () => {
    if (!window.confirm("Apagar toda a memória do Lume? Esta ação não pode ser desfeita.")) {
      return;
    }
    void executar(() => pedir("/api/chat/memoria", { method: "DELETE" }));
  };

  if (!estado) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {erro || "A carregar a memória do Lume..."}
      </p>
    );
  }

  return (
    <section className="space-y-5">
      <Link href="/lume" className="text-sm underline">
        Voltar ao Lume
      </Link>

      <div className="space-y-2 text-sm leading-relaxed">
        <h2 className="text-lg font-semibold">Para que serve</h2>
        <p>
          Se ativares, o Lume guarda factos que disseres de forma explícita
          (por exemplo, «prefiro respostas mais curtas» ou «não gosto de exercícios
          de respiração») para não teres de os repetir noutras conversas.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Está desativada por defeito e podes desativá-la quando quiseres.</li>
          <li>
            Cada memória dura {estado.retencaoDias} dias e podes vê-la, editá-la ou
            apagá-la aqui. Guardamos no máximo {estado.limite}.
          </li>
          <li>
            Não guardamos diagnósticos, interpretações nem informação de saúde, e
            nada é guardado durante uma situação de crise.
          </li>
          <li>
            Os «assuntos em aberto» (por exemplo, uma consulta que se aproxima) são
            usados uma só vez: na conversa seguinte, o Lume pergunta como correu e esse
            assunto apaga-se.
          </li>
          <li>
            O texto das memórias é enviado, sem nomes nem contactos, aos serviços de
            IA que geram as respostas (Gemini e Groq). Apagar aqui não apaga o que
            esses serviços já tenham tratado.
          </li>
        </ul>
        <p className="text-xs text-muted-foreground">
          Demonstração académica com dados fictícios. Texto a validar por especialista
          e pela instituição antes de qualquer uso com dados reais.
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-4">
        <span id="memoria-ativa-rotulo" className="text-sm font-medium">
          Memória do Lume {estado.ativa ? "ativa" : "desativada"}
        </span>
        <Switch
          checked={estado.ativa}
          disabled={ocupado}
          onCheckedChange={(valor) => void alternar(valor)}
          aria-labelledby="memoria-ativa-rotulo"
        />
      </div>

      {erro && (
        <p role="alert" className="text-sm text-destructive">
          {erro}
        </p>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            O que o Lume guardou ({estado.memorias.length}/{estado.limite})
          </h2>
          {estado.memorias.length > 0 && (
            <button
              type="button"
              disabled={ocupado}
              onClick={apagarTudo}
              className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
            >
              Apagar toda a memória
            </button>
          )}
        </div>

        {!estado.ativa && estado.memorias.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Com a memória desativada, estas entradas não são usadas nem acrescentadas.
          </p>
        )}

        {estado.memorias.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ainda não há nada guardado.</p>
        ) : (
          <ul className="space-y-3">
            {estado.memorias.map((m) => (
              <li key={m.id} className="space-y-2 rounded-xl border border-border p-4">
                <p className="text-xs text-muted-foreground">
                  {ROTULOS[m.categoria]}
                  {m.pessoaCuidada ? ` · sobre ${m.pessoaCuidada.nome}` : ""}
                  {m.origem === "EDITADA" ? " · editada por ti" : ""} · expira em{" "}
                  {new Date(m.expiraEm).toLocaleDateString("pt-PT")}
                </p>

                {aEditar === m.id ? (
                  <div className="space-y-2">
                    <Textarea
                      value={textoEdicao}
                      maxLength={200}
                      onChange={(e) => setTextoEdicao(e.target.value)}
                      aria-label="Texto da memória"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={ocupado || textoEdicao.trim() === ""}
                        onClick={() => void guardarEdicao(m.id)}
                        className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => setAEditar(null)}
                        className="rounded-lg border px-3 py-2 text-sm"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm">{m.texto}</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => {
                          setAEditar(m.id);
                          setTextoEdicao(m.texto);
                        }}
                        className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => void apagar(m.id)}
                        className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
                      >
                        Apagar
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
