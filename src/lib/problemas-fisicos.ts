export interface ProblemaFisicoInput {
  zona: string;
  observacao?: string | null;
}

export function validarProblemasFisicos(
  value: unknown,
): value is ProblemaFisicoInput[] {
  if (!Array.isArray(value)) return false;
  const zonas = new Set<string>();
  return value.every((item) => {
    if (!item || typeof item.zona !== "string" || !item.zona.trim())
      return false;
    if (item.observacao != null && typeof item.observacao !== "string")
      return false;
    const zona = item.zona.trim();
    if (zonas.has(zona)) return false;
    zonas.add(zona);
    return true;
  });
}
