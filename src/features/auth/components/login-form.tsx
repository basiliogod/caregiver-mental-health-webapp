"use client";
import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Asset } from "@/components/layout/asset";
import { PageHeader } from "@/components/data-display/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ADMIN_PREVIEW } from "@/features/admin/preview";
import { destinationFor, homeFor, type UserRole } from "@/lib/auth-routes";

interface LoginResponse {
  user?: { role: UserRole };
  error?: string;
}

/** Formulário único de login para cuidadores e administradores. */
export function LoginForm({
  next,
  contaEliminada = false,
}: {
  next?: string;
  /** Depois de "Eliminar todos os meus dados" no perfil. */
  contaEliminada?: boolean;
}) {
  const router = useRouter();
  const emailId = useId();
  const passwordId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    // Pré-visualização do painel: sem base de dados, entra-se direto no painel.
    if (ADMIN_PREVIEW) {
      setPassword("");
      router.replace(homeFor("ADMINISTRADOR"));
      return;
    }
    if (!email.trim() || !password) {
      setError("Introduz o email e a palavra-passe.");
      return;
    }
    setBusy(true);
    setError(null);
    let response: Response;
    try {
      response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
    } catch {
      setError("Sem ligação. Verifica a rede e tenta novamente.");
      setBusy(false);
      return;
    }
    const data = (await response.json().catch(() => null)) as LoginResponse;
    if (!response.ok || !data?.user) {
      setError(data?.error ?? "Não foi possível iniciar sessão.");
      setBusy(false);
      return;
    }
    // Esta página fica preservada em memória: não guardar a palavra-passe.
    setPassword("");
    router.replace(destinationFor(data.user.role, next));
    router.refresh();
  }

  return (
    <>
      <header className="app-header">
        <div className="header-inner admin-header">
          <span />
          <div className="brand">
            <Asset name="imgMascoteVetorial1" className="header-asset" />
            <span>CUIDAR DE QUEM CUIDA</span>
          </div>
          <span />
        </div>
      </header>
      <main className="app-main admin-login">
        <form
          className="page-stack form-container"
          onSubmit={submit}
          noValidate
        >
          <PageHeader
            title="Iniciar sessão"
            description="Entra com o email e a palavra-passe da tua conta."
          />
          {contaEliminada && !error && (
            <p className="banner success compact" role="status">
              A tua conta e todos os teus dados foram eliminados.
            </p>
          )}
          {error && (
            <p className="banner error compact" role="alert">
              {error}
            </p>
          )}
          <div className="admin-field">
            <label htmlFor={emailId}>Email</label>
            <Input
              id={emailId}
              type="email"
              autoComplete="username"
              placeholder="nome@exemplo.pt"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="admin-field">
            <label htmlFor={passwordId}>Palavra-passe</label>
            <Input
              id={passwordId}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <Button type="submit" className="cta cta-login" disabled={busy}>
            {busy ? "A entrar…" : "Entrar"}
          </Button>
          <p className="auth-alternativa">
            Ainda não tens conta? <Link href="/registo">Criar conta</Link>
          </p>
        </form>
      </main>
    </>
  );
}
