"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Asset } from "@/components/layout/asset";
import { BackButton } from "@/components/layout/back-button";
import { Button } from "@/components/ui/button";
import { ADMIN_LOGIN, api, useApi } from "../api";
import type { ListaAlertas } from "../types";

interface Toast {
  title: string;
  description: string;
  tone?: "success" | "error";
}

interface AdminContextValue {
  /** Cuidadores em risco ainda por contactar; `null` enquanto carrega. */
  porContactar: number | null;
  refreshAlertas: () => void;
  showToast: (toast: Toast) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminContextValue {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin requer o AdminShell");
  return value;
}

const TABS = [
  { href: "/admin/recursos", label: "Recursos", asset: "imgIconeRecursos" },
  {
    href: "/admin/cuidadores-risco",
    label: "Em risco",
    asset: "imgIconeEmRisco",
  },
] as const;

const TOAST_MS = 4000;

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const alertas = useApi<ListaAlertas>(
    "/api/admin/cuidadores-risco?filtro=por_contactar",
  );
  const [toast, setToast] = useState<Toast | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const porContactar = alertas.data?.totalPorContactar ?? null;
  const refreshAlertas = alertas.refresh;
  const showToast = useCallback((next: Toast) => setToast(next), []);
  const context = useMemo(
    () => ({ porContactar, refreshAlertas, showToast }),
    [porContactar, refreshAlertas, showToast],
  );

  const tab = TABS.find((item) => pathname.startsWith(item.href));
  const back = tab && pathname !== tab.href ? tab.href : null;

  async function logout() {
    setLeaving(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
      window.location.assign(ADMIN_LOGIN);
    } catch {
      setLeaving(false);
      setToast({
        title: "Não foi possível sair",
        description: "Tenta novamente dentro de momentos.",
        tone: "error",
      });
    }
  }

  return (
    <AdminContext value={context}>
      <a href="#conteudo" className="skip-link">
        Saltar para o conteúdo
      </a>
      <header className="app-header">
        <div className="header-inner admin-header">
          <div className="admin-header-start">
            {back && <BackButton href={back} />}
          </div>
          <Link
            href="/admin/recursos"
            className="brand"
            aria-label="Cuidar de Quem Cuida — Administração"
          >
            <Asset name="imgMascoteVetorial1" className="header-asset" />
            <span>CUIDAR DE QUEM CUIDA</span>
          </Link>
          <div className="admin-header-end">
            {!back && (
              <Button
                className="cta cta-outline cta-pill"
                onClick={logout}
                disabled={leaving}
              >
                Sair
              </Button>
            )}
          </div>
        </div>
      </header>
      <main id="conteudo" className="app-main admin-main" tabIndex={-1}>
        {children}
      </main>
      {toast && (
        <div
          className={`admin-toast ${toast.tone === "error" ? "error" : ""}`}
          role={toast.tone === "error" ? "alert" : "status"}
        >
          {toast.tone !== "error" && <Asset name="imgIconeSucesso" />}
          <div>
            <strong>{toast.title}</strong>
            <p>{toast.description}</p>
          </div>
        </div>
      )}
      <nav className="bottom-nav" aria-label="Navegação do administrador">
        <div className="nav-inner admin-nav">
          {TABS.map((item) => {
            const active = item === tab;
            const badge = item.asset === "imgIconeEmRisco" && !!porContactar;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="nav-item"
                aria-current={active ? "page" : undefined}
              >
                <span className="nav-icon admin-nav-icon">
                  <Asset
                    name={active ? `${item.asset}Ativo` : item.asset}
                    className="nav-asset"
                  />
                  {badge && (
                    <span className="nav-badge" aria-hidden="true">
                      {porContactar > 99 ? "99+" : porContactar}
                    </span>
                  )}
                </span>
                <span>
                  {item.label}
                  {badge && (
                    <span className="sr-only">
                      {" "}
                      ({porContactar} por contactar)
                    </span>
                  )}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </AdminContext>
  );
}
