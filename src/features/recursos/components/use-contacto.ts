"use client";
import { useCallback } from "react";
import { useToast } from "@/components/layout/toast";
import { AVISOS_RECURSO } from "../recursos";

/**
 * Ações de contacto com um recurso. A chamada segue pela ligação `tel:`
 * (o sistema abre o marcador); aqui só se dá o feedback do protótipo.
 */
export function useContacto() {
  const { toast, showToast } = useToast();

  const aLigar = useCallback(
    () => showToast(AVISOS_RECURSO.aLigar),
    [showToast],
  );

  const copiar = useCallback(
    async (numero: string) => {
      try {
        if (!navigator.clipboard) throw new Error("Clipboard indisponível");
        await navigator.clipboard.writeText(numero.trim());
        showToast(AVISOS_RECURSO.copiado);
      } catch {
        showToast(AVISOS_RECURSO.falhaCopiar);
      }
    },
    [showToast],
  );

  return { toast, aLigar, copiar };
}
