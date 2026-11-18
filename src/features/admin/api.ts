"use client";
import { useEffect, useState } from "react";
import { LOGIN_PATH, loginUrl } from "@/lib/auth-routes";
import { ADMIN_PREVIEW } from "./preview";

export const ADMIN_LOGIN = LOGIN_PATH;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Pedido JSON à API interna; uma sessão em falta devolve o admin ao login. */
export async function api<T>(
  url: string,
  init?: { method?: string; body?: unknown },
): Promise<T> {
  if (ADMIN_PREVIEW) {
    const { mockRequest } = await import("./mock-api");
    const { status, json } = await mockRequest(
      url,
      init?.method ?? "GET",
      init?.body,
    );
    const data = json as { error?: string };
    if (status >= 400)
      throw new ApiError(data.error ?? "Ocorreu um erro.", status);
    return json as T;
  }
  let response: Response;
  try {
    response = await fetch(url, {
      method: init?.method ?? "GET",
      headers:
        init?.body !== undefined
          ? { "Content-Type": "application/json" }
          : undefined,
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError("Sem ligação. Verifica a rede e tenta novamente.", 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (
      (response.status === 401 || response.status === 403) &&
      window.location.pathname !== ADMIN_LOGIN
    )
      // Navegação completa: descarta o estado em memória da sessão expirada.
      window.location.assign(
        loginUrl(window.location.pathname + window.location.search),
      );
    throw new ApiError(
      data?.error ?? "Ocorreu um erro. Tenta novamente.",
      response.status,
    );
  }
  return data as T;
}

type Settled<T> =
  | { url: string; ok: true; data: T }
  | { url: string; ok: false; error: ApiError };

/**
 * Carrega um recurso da API e volta a pedi-lo quando o URL muda. Num novo
 * pedido ao mesmo URL os dados anteriores continuam visíveis até chegar a
 * resposta, para a lista não piscar ao atualizar.
 */
export function useApi<T>(url: string) {
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<Settled<T> | null>(null);
  useEffect(() => {
    let current = true;
    api<T>(url).then(
      (data) => current && setResult({ url, ok: true, data }),
      (error: ApiError) => current && setResult({ url, ok: false, error }),
    );
    return () => {
      current = false;
    };
  }, [url, retry]);
  const settled = result?.url === url ? result : null;
  return {
    data: settled?.ok ? settled.data : null,
    error: settled && !settled.ok ? settled.error : null,
    loading: !settled,
    refresh: () => {
      setResult((previous) => (previous?.ok ? previous : null));
      setRetry((value) => value + 1);
    },
  };
}
