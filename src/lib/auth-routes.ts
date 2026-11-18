/**
 * Rotas de autenticação partilhadas entre servidor e cliente.
 * Há uma única página de login para cuidadores e administradores; o destino
 * depois de entrar depende do papel da conta.
 */
export type UserRole = "CUIDADOR" | "ADMINISTRADOR";

export const LOGIN_PATH = "/login";

const HOME: Record<UserRole, string> = {
  CUIDADOR: "/bem-estar",
  ADMINISTRADOR: "/admin/recursos",
};

export function homeFor(role: UserRole): string {
  return HOME[role];
}

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/**
 * Valida o destino pedido em `?next=`: só aceita caminhos internos que
 * pertençam à área do papel autenticado. Caso contrário devolve a página
 * inicial desse papel (evita redirecionamentos abertos e ciclos).
 */
export function destinationFor(
  role: UserRole,
  next: string | null | undefined,
): string {
  const fallback = homeFor(role);
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  if (next.includes("\\")) return fallback;
  let pathname: string;
  try {
    const url = new URL(next, "http://local.invalid");
    if (url.origin !== "http://local.invalid") return fallback;
    pathname = url.pathname;
  } catch {
    return fallback;
  }
  if (pathname === LOGIN_PATH || pathname.startsWith("/api/")) return fallback;
  if (role === "ADMINISTRADOR")
    return isAdminPath(pathname) && pathname !== "/admin/login"
      ? next
      : fallback;
  return isAdminPath(pathname) ? fallback : next;
}

/** URL do login que, depois de entrar, regressa à página atual. */
export function loginUrl(next?: string): string {
  return next && next !== LOGIN_PATH
    ? `${LOGIN_PATH}?next=${encodeURIComponent(next)}`
    : LOGIN_PATH;
}
