"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAVIGATION } from "@/features/bem-estar/presentation";
import { Asset } from "./asset";
import { ThemeToggle } from "./theme-toggle";
import {
  Bell,
  BookOpen,
  ChartNoAxesCombined,
  House,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { BackButton } from "./back-button";
const NAV_ICONS: Record<string, LucideIcon> = {
  "/inicio": House,
  "/bem-estar": ChartNoAxesCombined,
  "/recursos": BookOpen,
  "/lembretes": Bell,
};
/**
 * Destino do botão de retroceder do cabeçalho em cada ecrã do cuidador.
 * O Início é a raiz da navegação e não tem botão de retroceder.
 */
function backHref(pathname: string) {
  if (pathname === "/inicio") return null;
  if (
    pathname === "/bem-estar" ||
    pathname === "/lembretes" ||
    pathname === "/recursos" ||
    pathname === "/perfil"
  )
    return "/inicio";
  if (pathname === "/perfil/historico" || pathname === "/perfil/pessoas")
    return "/perfil";
  if (pathname.startsWith("/perfil/pessoas/")) return "/perfil/pessoas";
  if (pathname.startsWith("/lembretes/")) return "/lembretes";
  if (pathname.startsWith("/recursos/")) return "/recursos";
  if (pathname.includes("/historico/")) return "/bem-estar/historico";
  return "/bem-estar";
}
export function CarerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const back = backHref(pathname);
  return (
    <>
      <a href="#conteudo" className="skip-link">
        Saltar para o conteúdo
      </a>
      <header className="app-header">
        <div className="header-inner">
          {back ? (
            <BackButton href={back} />
          ) : (
            <span className="back-button-spacer" aria-hidden="true" />
          )}
          <Link
            href="/inicio"
            className="brand"
            aria-label="Cuidar de Quem Cuida — Início"
          >
            <Asset name="imgMascoteVetorial1" />
            <span>CUIDAR DE QUEM CUIDA</span>
          </Link>
          <div className="header-actions">
            <ThemeToggle />
            <Link
              className="min-h-11 min-w-11 flex items-center justify-center"
              href="/perfil"
              aria-label="Perfil"
            >
              <UserRound className="ui-icon" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>
      <main id="conteudo" className="app-main" tabIndex={-1}>
        {children}
      </main>
      <nav className="bottom-nav" aria-label="Navegação principal">
        <div className="nav-inner">
          {NAVIGATION.map((item) => {
            const Icon = NAV_ICONS[item.href];
            return (
              <Link
                key={item.href}
                href={item.href}
                className="nav-item"
                aria-current={
                  pathname.startsWith(item.href) ? "page" : undefined
                }
              >
                <span className="nav-icon">
                  {Icon ? (
                    <Icon aria-hidden="true" />
                  ) : (
                    <Asset name="imgMascoteVetorial" />
                  )}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
