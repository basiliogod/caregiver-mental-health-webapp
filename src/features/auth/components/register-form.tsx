"use client";
import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Asset } from "@/components/layout/asset";
import { BackButton } from "@/components/layout/back-button";
import { PageHeader } from "@/components/data-display/primitives";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { homeFor, LOGIN_PATH } from "@/lib/auth-routes";
import {
  MIN_PALAVRA_PASSE,
  ORDEM_CAMPOS,
  validarRegisto,
  type CampoRegisto,
  type DadosRegisto,
  type ErrosRegisto,
} from "../registo";

const VAZIO: DadosRegisto = {
  email: "",
  palavraPasse: "",
  confirmacao: "",
  consentimento: false,
};

/** M0_Criar conta: registo de cuidador com email, palavra-passe e consentimento. */
export function RegisterForm() {
  const router = useRouter();
  const id = useId();
  const ids = {
    email: `${id}-email`,
    palavraPasse: `${id}-palavra-passe`,
    confirmacao: `${id}-confirmacao`,
    consentimento: `${id}-consentimento`,
  } satisfies Record<CampoRegisto, string>;
  const [dados, setDados] = useState<DadosRegisto>(VAZIO);
  const [erros, setErros] = useState<ErrosRegisto>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [aCriar, setACriar] = useState(false);

  function atualizar<C extends CampoRegisto>(campo: C, valor: DadosRegisto[C]) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
    // O erro de um campo desaparece logo que é alterado.
    setErros((atual) => {
      if (!atual[campo]) return atual;
      const seguinte = { ...atual };
      delete seguinte[campo];
      return seguinte;
    });
  }

  function focar(campo: CampoRegisto) {
    document.getElementById(ids[campo])?.focus();
  }

  async function submeter(event: React.FormEvent) {
    event.preventDefault();
    setErroGeral(null);
    const encontrados = validarRegisto(dados);
    setErros(encontrados);
    const primeiro = ORDEM_CAMPOS.find((campo) => encontrados[campo]);
    if (primeiro) {
      focar(primeiro);
      return;
    }
    setACriar(true);
    let response: Response;
    try {
      response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: dados.email.trim(),
          password: dados.palavraPasse,
          consentimentoAnonimizacao: dados.consentimento,
        }),
      });
    } catch {
      setErroGeral("Sem ligação. Verifica a rede e tenta novamente.");
      setACriar(false);
      return;
    }
    if (!response.ok) {
      const corpo = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (response.status === 409) {
        setErros({
          email: "Já existe uma conta com este email. Entra com a tua palavra-passe.",
        });
        focar("email");
      } else {
        setErroGeral(corpo?.error ?? "Não foi possível criar a conta. Tenta novamente.");
      }
      setACriar(false);
      return;
    }
    // A sessão já foi iniciada pela API. Esta página fica preservada em
    // memória (Activity): não guardar as palavras-passe.
    setDados(VAZIO);
    setACriar(false);
    router.replace(homeFor("CUIDADOR"));
    router.refresh();
  }

  const invalido = (campo: CampoRegisto) => Boolean(erros[campo]);
  const descrito = (campo: CampoRegisto, extra?: string) =>
    [extra, erros[campo] ? `${ids[campo]}-erro` : null].filter(Boolean).join(" ") ||
    undefined;
  const erro = (campo: CampoRegisto) =>
    erros[campo] && (
      <p className="field-error" id={`${ids[campo]}-erro`}>
        {erros[campo]}
      </p>
    );

  return (
    <>
      <header className="app-header">
        <div className="header-inner admin-header">
          <BackButton href={LOGIN_PATH} />
          <div className="brand">
            <Asset name="imgMascoteVetorial1" className="header-asset" />
            <span>CUIDAR DE QUEM CUIDA</span>
          </div>
          <span />
        </div>
      </header>
      <main className="app-main admin-login">
        <form className="page-stack form-container" onSubmit={submeter} noValidate>
          <PageHeader
            title="Criar conta"
            description="Vamos criar a tua conta. Tu defines o email e a palavra-passe."
          />
          {erroGeral && (
            <p className="banner error compact" role="alert">
              {erroGeral}
            </p>
          )}
          <Campo id={ids.email} rotulo="Email">
            <Input
              id={ids.email}
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="exemplo@email.com"
              value={dados.email}
              onChange={(e) => atualizar("email", e.target.value)}
              aria-invalid={invalido("email")}
              aria-describedby={descrito("email")}
            />
            {erro("email")}
          </Campo>
          <Campo id={ids.palavraPasse} rotulo="Palavra-passe">
            <Input
              id={ids.palavraPasse}
              type="password"
              autoComplete="new-password"
              placeholder={`Mínimo de ${MIN_PALAVRA_PASSE} caracteres`}
              value={dados.palavraPasse}
              onChange={(e) => atualizar("palavraPasse", e.target.value)}
              aria-invalid={invalido("palavraPasse")}
              aria-describedby={descrito("palavraPasse", `${ids.palavraPasse}-dica`)}
            />
            {erro("palavraPasse") ?? (
              <p className="registo-dica" id={`${ids.palavraPasse}-dica`}>
                Usa pelo menos {MIN_PALAVRA_PASSE} caracteres.
              </p>
            )}
          </Campo>
          <Campo id={ids.confirmacao} rotulo="Confirmar palavra-passe">
            <Input
              id={ids.confirmacao}
              type="password"
              autoComplete="new-password"
              placeholder="Repete a palavra-passe"
              value={dados.confirmacao}
              onChange={(e) => atualizar("confirmacao", e.target.value)}
              aria-invalid={invalido("confirmacao")}
              aria-describedby={descrito("confirmacao")}
            />
            {erro("confirmacao")}
          </Campo>
          <div className="registo-consentimento-campo">
            <div className="registo-consentimento">
              <Checkbox
                id={ids.consentimento}
                className="registo-checkbox"
                checked={dados.consentimento}
                onCheckedChange={(valor) => atualizar("consentimento", valor === true)}
                aria-labelledby={`${ids.consentimento}-texto`}
                aria-invalid={invalido("consentimento")}
                aria-describedby={descrito("consentimento")}
              />
              <span
                id={`${ids.consentimento}-texto`}
                className="registo-consentimento-texto"
                onClick={() => atualizar("consentimento", !dados.consentimento)}
              >
                Li e aceito a forma como os meus dados emocionais são usados.
              </span>
            </div>
            {erro("consentimento")}
          </div>
          <Button type="submit" className="cta cta-login" disabled={aCriar}>
            {aCriar ? "A criar conta…" : "Criar conta"}
          </Button>
          <p className="auth-alternativa">
            Já tens conta? <Link href={LOGIN_PATH}>Entrar</Link>
          </p>
        </form>
      </main>
    </>
  );
}

function Campo({
  id,
  rotulo,
  children,
}: {
  id: string;
  rotulo: string;
  children: ReactNode;
}) {
  return (
    <div className="admin-field">
      <label htmlFor={id}>{rotulo}</label>
      {children}
    </div>
  );
}
