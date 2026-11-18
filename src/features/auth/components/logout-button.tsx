"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { LOGIN_PATH } from "@/lib/auth-routes";

export function LogoutButton() {
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState(false);

  async function logout() {
    setLeaving(true);
    setError(false);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      // Navegação completa: descarta o estado em memória da sessão.
      window.location.assign(LOGIN_PATH);
    } catch {
      setLeaving(false);
      setError(true);
    }
  }

  return (
    <>
      {error && (
        <p className="banner error compact" role="alert">
          Não foi possível terminar a sessão. Tenta novamente.
        </p>
      )}
      <Button
        className="cta cta-outline"
        onClick={logout}
        disabled={leaving}
      >
        {leaving ? "A sair…" : "Terminar sessão"}
      </Button>
    </>
  );
}
