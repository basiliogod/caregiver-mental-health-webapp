/** Pedido à API com a mensagem de erro do servidor quando existe. */
export async function enviar(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const dados = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(dados?.error ?? "Tenta novamente dentro de momentos.");
  }
}

export const eliminarPessoa = (id: string) =>
  enviar(`/api/dependentes/${id}`, "DELETE");
