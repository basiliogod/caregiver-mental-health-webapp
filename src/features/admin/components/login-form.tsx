"use client";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Asset } from "@/components/layout/asset";
import { PageHeader } from "@/components/data-display/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, type ApiError } from "../api";
import { ADMIN_PREVIEW } from "../preview";

export function AdminLogin() {
  const router = useRouter();
  const emailId = useId();
  const passwordId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    // Pré-visualização: o login não é validado, entra-se direto no painel.
    if (ADMIN_PREVIEW) {
      setPassword("");
      router.replace("/admin/recursos");
      return;
    }
    if (!email.trim() || !password) {
      setError("Introduz o email e a palavra-passe.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { user } = await api<{ user: { role: string } }>(
        "/api/auth/login",
        { method: "POST", body: { email, password } },
      );
      if (user.role !== "ADMINISTRADOR") {
        await api("/api/auth/logout", { method: "POST" }).catch(() => null);
        setError("Esta área é reservada a administradores.");
        setBusy(false);
        return;
      }
      // Esta página fica preservada em memória: não guardar a palavra-passe.
      setPassword("");
      setBusy(false);
      router.replace("/admin/recursos");
    } catch (failure) {
      setError((failure as ApiError).message);
      setBusy(false);
    }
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
            title="Área do Administrador"
            description="Gestão do catálogo de recursos de apoio."
          />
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
              placeholder="admin@exemplo.pt"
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
        </form>
      </main>
    </>
  );
}
