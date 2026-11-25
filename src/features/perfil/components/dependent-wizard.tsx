"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Asset } from "@/components/layout/asset";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  adicionarDoenca,
  alternarSugestao,
  guardarZona,
  payloadDe,
  RASCUNHO_VAZIO,
  rascunhoDe,
  removerZona,
  SEXOS,
  sexoLabel,
  SUGESTOES_DOENCAS,
  SUGESTOES_PROBLEMAS,
  temSugestao,
  validarDados,
  type ErrosDados,
  type PessoaCuidada,
  type Rascunho,
  type Zona,
} from "../pessoa";
import { enviar, eliminarPessoa } from "../api";
import { BodySilhouette } from "./body-silhouette";

type Passo = 1 | 2 | 3 | 4;
const LISTA = "/perfil/pessoas";

/**
 * M0_Pessoa cuidada: assistente de 4 passos para adicionar ou editar.
 *
 * A rota fica preservada (Activity) depois de sair por qualquer caminho
 * (Cancelar, retroceder, barra de navegação). Quando é escondida, os efeitos
 * são desmontados: muda-se a chave para a próxima visita começar do início.
 */
export function DependentWizard({ pessoa }: { pessoa?: PessoaCuidada }) {
  const [visita, setVisita] = useState(0);
  useEffect(() => () => setVisita((v) => v + 1), []);
  return <Assistente key={visita} pessoa={pessoa} />;
}

function Assistente({ pessoa }: { pessoa?: PessoaCuidada }) {
  const router = useRouter();
  const editar = Boolean(pessoa);
  const [rascunho, setRascunho] = useState<Rascunho>(() =>
    pessoa ? rascunhoDe(pessoa) : RASCUNHO_VAZIO,
  );
  const [passo, setPasso] = useState<Passo>(1);
  const [erros, setErros] = useState<ErrosDados>({});
  // Passo 2: zona em edição e se a silhueta grande está aberta para escolher.
  const [zonaAtiva, setZonaAtiva] = useState<Zona | null>(null);
  const [observacao, setObservacao] = useState("");
  const [aEscolher, setAEscolher] = useState(false);
  const [doenca, setDoenca] = useState("");
  const [aGuardar, setAGuardar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [concluido, setConcluido] = useState(false);
  const [remover, setRemover] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);

  // Cada ecrã novo leva o foco ao título, para leitores de ecrã.
  const ecra = `${passo}-${zonaAtiva ?? ""}-${aEscolher}-${concluido}`;
  const primeiroEcra = useRef(ecra);
  useEffect(() => {
    if (ecra === primeiroEcra.current) return;
    titulo.current?.focus();
    window.scrollTo({ top: 0 });
  }, [ecra]);

  const atualizar = (parcial: Partial<Rascunho>) => {
    setRascunho((atual) => ({ ...atual, ...parcial }));
    // O erro de um campo desaparece logo que é corrigido.
    setErros((atual) => {
      const campos = Object.keys(parcial).filter((c) => c in atual);
      if (!campos.length) return atual;
      const seguinte = { ...atual };
      for (const c of campos) delete seguinte[c as keyof ErrosDados];
      return seguinte;
    });
  };
  const irPara = (proximo: Passo) => {
    setErro(null);
    setPasso(proximo);
  };

  function seguinteDados() {
    const encontrados = validarDados(rascunho);
    setErros(encontrados);
    if (Object.keys(encontrados).length) {
      const primeiro = Object.keys(encontrados)[0];
      document.getElementById(`pessoa-${primeiro}`)?.focus();
      return;
    }
    irPara(2);
  }

  function abrirZona(zona: Zona) {
    setZonaAtiva(zona);
    setObservacao(
      rascunho.zonas.find((z) => z.zona === zona)?.observacao ?? "",
    );
  }
  function fecharZona() {
    setZonaAtiva(null);
    setAEscolher(false);
  }
  function guardarZonaAtiva() {
    if (!zonaAtiva || !observacao.trim()) return;
    atualizar({ zonas: guardarZona(rascunho.zonas, zonaAtiva, observacao) });
    fecharZona();
  }

  function juntarDoenca(nome: string) {
    atualizar({ doencas: adicionarDoenca(rascunho.doencas, nome) });
  }

  async function confirmar() {
    setAGuardar(true);
    setErro(null);
    try {
      await enviar(
        pessoa ? `/api/dependentes/${pessoa.id}` : "/api/dependentes",
        pessoa ? "PUT" : "POST",
        payloadDe(rascunho),
      );
      setConcluido(true);
      router.refresh();
    } catch (error) {
      setErro(error instanceof Error ? error.message : String(error));
    } finally {
      setAGuardar(false);
    }
  }

  async function removerPessoa() {
    if (!pessoa) return;
    setAGuardar(true);
    setErro(null);
    try {
      await eliminarPessoa(pessoa.id);
      router.replace(`${LISTA}?aviso=removida`);
      router.refresh();
    } catch (error) {
      setErro(error instanceof Error ? error.message : String(error));
      setAGuardar(false);
    }
  }

  const nome = rascunho.nome.trim();

  if (concluido)
    return (
      <div className="form-container pessoa-sucesso">
        <span className="pessoa-sucesso-icone">
          <Asset name="imgIconeConcluido" />
        </span>
        <h1 ref={titulo} tabIndex={-1}>
          {tituloSucesso(nome, rascunho.sexo, editar)}
        </h1>
        <p>O perfil ficou guardado na tua conta. Podes editá-lo quando quiseres.</p>
        <Link href={LISTA} className="cta cta-lg">
          Ver pessoas cuidadas
        </Link>
      </div>
    );

  let conteudo: ReactNode;
  let subtitulo: string | null = null;
  let acoes: ReactNode;
  let cabecalho = "";

  if (passo === 1) {
    cabecalho = "Dados básicos";
    subtitulo = "Indica o nome, a idade e o sexo da pessoa.";
    conteudo = (
      <>
        <Campo id="pessoa-nome" rotulo="Nome" erro={erros.nome}>
          <Input
            id="pessoa-nome"
            value={rascunho.nome}
            onChange={(e) => atualizar({ nome: e.target.value })}
            placeholder="Como se chama a pessoa?"
            autoComplete="off"
            maxLength={80}
            aria-invalid={Boolean(erros.nome)}
            aria-describedby={erros.nome ? "pessoa-nome-erro" : undefined}
          />
        </Campo>
        <Campo id="pessoa-idade" rotulo="Idade" erro={erros.idade}>
          <Input
            id="pessoa-idade"
            value={rascunho.idade}
            onChange={(e) =>
              atualizar({ idade: e.target.value.replace(/\D/g, "").slice(0, 3) })
            }
            placeholder="Ex.: 82"
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={Boolean(erros.idade)}
            aria-describedby={erros.idade ? "pessoa-idade-erro" : undefined}
          />
        </Campo>
        <fieldset className="pessoa-campo" aria-describedby={erros.sexo ? "pessoa-sexo-erro" : undefined}>
          <legend className="pessoa-rotulo">Sexo</legend>
          <div className="chip-row" id="pessoa-sexo" tabIndex={-1}>
            {SEXOS.map((sexo) => (
              <button
                key={sexo.value}
                type="button"
                className="filter-chip pessoa-chip"
                aria-pressed={rascunho.sexo === sexo.value}
                onClick={() => atualizar({ sexo: sexo.value })}
              >
                {sexo.label}
              </button>
            ))}
          </div>
          {erros.sexo && (
            <p className="field-error" id="pessoa-sexo-erro">
              {erros.sexo}
            </p>
          )}
        </fieldset>
      </>
    );
    acoes = (
      <>
        <button type="button" className="cta cta-lg" onClick={seguinteDados}>
          Seguinte
        </button>
        <Link href={LISTA} className="cta cta-outline cta-lg">
          Cancelar
        </Link>
      </>
    );
  } else if (passo === 2 && zonaAtiva) {
    cabecalho = "Problemas físicos";
    const existente = rascunho.zonas.some((z) => z.zona === zonaAtiva);
    conteudo = (
      <>
        <div>
          <span className="filter-chip pessoa-zona-chip">
            Zona selecionada: {zonaAtiva}
          </span>
        </div>
        <BodySilhouette tamanho="pequeno" selecionada={zonaAtiva} />
        <label htmlFor="pessoa-observacao" className="pessoa-pergunta">
          Que problemas existem em «{zonaAtiva}»?
        </label>
        <Textarea
          id="pessoa-observacao"
          className="pessoa-observacao"
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
          placeholder="Ex.: tremores na mão direita, pouca força no braço esquerdo…"
          maxLength={300}
        />
        <div className="chip-row" role="group" aria-label="Sugestões de problemas">
          {SUGESTOES_PROBLEMAS.map((sugestao) => (
            <button
              key={sugestao}
              type="button"
              className="filter-chip pessoa-chip"
              aria-pressed={temSugestao(observacao, sugestao)}
              onClick={() => setObservacao(alternarSugestao(observacao, sugestao))}
            >
              {sugestao}
            </button>
          ))}
        </div>
        {existente && (
          <button
            type="button"
            className="pessoa-link-perigo"
            onClick={() => {
              atualizar({ zonas: removerZona(rascunho.zonas, zonaAtiva) });
              fecharZona();
            }}
          >
            Remover esta zona
          </button>
        )}
      </>
    );
    acoes = (
      <>
        <button
          type="button"
          className="cta cta-lg"
          onClick={guardarZonaAtiva}
          disabled={!observacao.trim()}
        >
          Guardar zona
        </button>
        <button type="button" className="cta cta-outline cta-lg" onClick={fecharZona}>
          Cancelar
        </button>
      </>
    );
  } else if (passo === 2) {
    cabecalho = "Problemas físicos";
    const registadas = rascunho.zonas.map((z) => z.zona);
    const resumo = registadas.length > 0 && !aEscolher;
    subtitulo = resumo
      ? "Toca noutra parte do corpo para registar mais problemas."
      : "Toca na parte do corpo onde existem problemas ou deficiências.";
    conteudo = resumo ? (
      <>
        <BodySilhouette tamanho="medio" registadas={registadas} onEscolher={abrirZona} />
        <ul className="pessoa-lista">
          {rascunho.zonas.map((z) => (
            <li key={z.zona}>
              <button
                type="button"
                className="pessoa-cartao pessoa-zona"
                onClick={() => abrirZona(z.zona as Zona)}
                aria-label={`Editar ${z.zona}: ${z.observacao ?? ""}`}
              >
                <strong>{z.zona}</strong>
                <span>{z.observacao}</span>
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="cta cta-outline cta-lg"
          onClick={() => setAEscolher(true)}
        >
          + Adicionar outra zona
        </button>
      </>
    ) : (
      <>
        <BodySilhouette tamanho="grande" registadas={registadas} onEscolher={abrirZona} />
        <p className="pessoa-nota">
          Podes registar várias zonas. Se não houver problemas físicos, avança.
        </p>
      </>
    );
    acoes = (
      <button type="button" className="cta cta-lg" onClick={() => irPara(3)}>
        Seguinte
      </button>
    );
  } else if (passo === 3) {
    cabecalho = "Doenças";
    subtitulo = "Que doenças tem a pessoa cuidada?";
    conteudo = (
      <>
        <form
          className="pessoa-doenca-form"
          onSubmit={(e) => {
            e.preventDefault();
            juntarDoenca(doenca);
            setDoenca("");
          }}
        >
          <label htmlFor="pessoa-doenca" className="sr-only">
            Doença
          </label>
          <Input
            id="pessoa-doenca"
            value={doenca}
            onChange={(e) => setDoenca(e.target.value)}
            placeholder="Escreve uma doença…"
            autoComplete="off"
            maxLength={80}
          />
          <button type="submit" className="cta cta-outline pessoa-adicionar" disabled={!doenca.trim()}>
            Adicionar
          </button>
        </form>
        {rascunho.doencas.length > 0 && (
          <ul className="pessoa-lista" aria-label="Doenças adicionadas">
            {rascunho.doencas.map((d) => (
              <li key={d} className="pessoa-cartao pessoa-doenca">
                <span>{d}</span>
                <button
                  type="button"
                  aria-label={`Remover ${d}`}
                  onClick={() =>
                    atualizar({ doencas: rascunho.doencas.filter((x) => x !== d) })
                  }
                >
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="pessoa-rotulo pessoa-rotulo-suave">Sugestões comuns</p>
        <div className="chip-row" role="group" aria-label="Sugestões comuns">
          {SUGESTOES_DOENCAS.map((sugestao) => {
            const ativa = rascunho.doencas.some(
              (d) => d.localeCompare(sugestao, "pt-PT", { sensitivity: "base" }) === 0,
            );
            return (
              <button
                key={sugestao}
                type="button"
                className="filter-chip pessoa-chip"
                aria-pressed={ativa}
                onClick={() =>
                  ativa
                    ? atualizar({
                        doencas: rascunho.doencas.filter(
                          (d) => d.localeCompare(sugestao, "pt-PT", { sensitivity: "base" }) !== 0,
                        ),
                      })
                    : juntarDoenca(sugestao)
                }
              >
                {sugestao}
              </button>
            );
          })}
        </div>
        <p className="pessoa-nota pessoa-nota-esquerda">
          Sem doenças a indicar? Podes avançar sem preencher.
        </p>
      </>
    );
    acoes = (
      <button type="button" className="cta cta-lg" onClick={() => irPara(4)}>
        Seguinte
      </button>
    );
  } else {
    cabecalho = "Resumo do perfil";
    subtitulo = editar
      ? "Confirma as alterações antes de as guardar."
      : "Confirma os dados antes de adicionar a pessoa cuidada.";
    conteudo = (
      <>
        <Resumo titulo="Dados básicos" onEditar={() => irPara(1)}>
          <p>Nome: {nome}</p>
          <p>
            Idade: {rascunho.idade} anos
            {rascunho.sexo && ` · Sexo: ${sexoLabel(rascunho.sexo)}`}
          </p>
        </Resumo>
        <Resumo titulo="Problemas físicos" onEditar={() => irPara(2)}>
          {rascunho.zonas.length ? (
            rascunho.zonas.map((z) => (
              <p key={z.zona}>
                {z.zona}: {minuscula(z.observacao ?? "")}
              </p>
            ))
          ) : (
            <p>Sem problemas físicos registados</p>
          )}
        </Resumo>
        <Resumo titulo="Doenças" onEditar={() => irPara(3)}>
          <p>{rascunho.doencas.length ? rascunho.doencas.join(" · ") : "Sem doenças registadas"}</p>
        </Resumo>
        {erro && (
          <p className="banner error compact" role="alert">
            Não foi possível guardar. {erro}
          </p>
        )}
        {editar && (
          <button
            type="button"
            className="cta cta-danger-outline cta-md"
            onClick={() => setRemover(true)}
          >
            Eliminar pessoa cuidada
          </button>
        )}
        {pessoa && (
          <ConfirmDialog
            open={remover}
            title={`Eliminar ${pessoa.nome}?`}
            description="O perfil e os dados de saúde desta pessoa serão eliminados da tua conta. Esta ação é irreversível."
            confirmLabel="Eliminar"
            busyLabel="A eliminar…"
            busy={aGuardar}
            error={remover ? erro : null}
            onConfirm={removerPessoa}
            onCancel={() => {
              setRemover(false);
              setErro(null);
            }}
          />
        )}
      </>
    );
    acoes = (
      <>
        <button
          type="button"
          className="cta cta-lg pessoa-confirmar"
          onClick={confirmar}
          disabled={aGuardar}
        >
          {aGuardar
            ? "A guardar…"
            : editar
              ? "Guardar alterações"
              : "Confirmar e adicionar pessoa"}
        </button>
        <button
          type="button"
          className="cta cta-outline cta-lg pessoa-voltar"
          onClick={() => irPara(3)}
          disabled={aGuardar}
        >
          Voltar
        </button>
      </>
    );
  }

  return (
    <div className="form-container pessoa-assistente">
      <div className="pessoa-progresso">
        <p className="pessoa-passo">
          {editar ? "EDITAR PESSOA CUIDADA" : "NOVA PESSOA CUIDADA"}
          <span aria-hidden="true">{"  ·  "}</span>
          <span className="sr-only">, </span>
          PASSO {passo}/4
        </p>
        <div className="pessoa-barras" aria-hidden="true">
          {[1, 2, 3, 4].map((n) => (
            <span key={n} data-feito={n <= passo || undefined} />
          ))}
        </div>
      </div>
      <div className="pessoa-titulo">
        <h1 ref={titulo} tabIndex={-1}>
          {cabecalho}
        </h1>
        {subtitulo && <p>{subtitulo}</p>}
      </div>
      <div className="pessoa-conteudo">{conteudo}</div>
      <div className="pessoa-acoes">{acoes}</div>
    </div>
  );
}

/** "Maria foi adicionada" / "João foi adicionado" / "O perfil de Alex foi adicionado". */
function tituloSucesso(nome: string, sexo: Rascunho["sexo"], editar: boolean) {
  if (editar) return `O perfil de ${nome} foi atualizado`;
  if (sexo === "FEMININO") return `${nome} foi adicionada`;
  if (sexo === "MASCULINO") return `${nome} foi adicionado`;
  return `O perfil de ${nome} foi adicionado`;
}

function minuscula(texto: string) {
  return texto ? texto[0].toLocaleLowerCase("pt-PT") + texto.slice(1) : texto;
}

function Campo({
  id,
  rotulo,
  erro,
  children,
}: {
  id: string;
  rotulo: string;
  erro?: string;
  children: ReactNode;
}) {
  return (
    <div className="pessoa-campo">
      <label htmlFor={id} className="pessoa-rotulo">
        {rotulo}
      </label>
      {children}
      {erro && (
        <p className="field-error" id={`${id}-erro`}>
          {erro}
        </p>
      )}
    </div>
  );
}

function Resumo({
  titulo,
  onEditar,
  children,
}: {
  titulo: string;
  onEditar: () => void;
  children: ReactNode;
}) {
  return (
    <section className="pessoa-cartao pessoa-resumo" aria-label={titulo}>
      <div className="pessoa-resumo-topo">
        <h2>{titulo}</h2>
        <button
          type="button"
          className="pessoa-editar"
          onClick={onEditar}
          aria-label={`Editar ${titulo.toLocaleLowerCase("pt-PT")}`}
        >
          Editar
        </button>
      </div>
      {children}
    </section>
  );
}

