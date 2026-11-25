"use client";
import type { LembreteInput } from "@/lib/lembretes";
import { loginUrl } from "@/lib/auth-routes";
import type { Lembrete } from "./frequencia";

export class LembreteError extends Error {}

async function pedido<T>(url: string, method: string, body?: unknown) {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new LembreteError("Sem ligação. Verifica a rede e tenta novamente.");
  }
  const data = await response.json().catch(() => null);
  if (response.status === 401) {
    window.location.assign(loginUrl(window.location.pathname));
  }
  if (!response.ok)
    throw new LembreteError(
      data?.error ?? "Não foi possível guardar. Tenta novamente.",
    );
  return data as T;
}

export function criarLembrete(input: LembreteInput) {
  return pedido<{ lembrete: Lembrete }>("/api/lembretes", "POST", input);
}

export function atualizarLembrete(id: string, input: LembreteInput) {
  return pedido<{ lembrete: Lembrete }>(`/api/lembretes/${id}`, "PUT", input);
}

export function eliminarLembrete(id: string) {
  return pedido<{ message: string }>(`/api/lembretes/${id}`, "DELETE");
}
