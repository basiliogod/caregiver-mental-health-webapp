import type { ToastMessage } from "@/components/layout/toast";

/** Pop-ups de feedback do ciclo de lembretes. */
export const AVISOS = {
  guardado: {
    title: "Lembretes guardados",
    description: "As tuas preferências foram atualizadas.",
  },
  eliminado: {
    title: "Lembrete eliminado",
    description: "Já não vais receber este lembrete.",
  },
  ativado: {
    title: "Lembrete ativado",
    description: "Vais voltar a receber esta pausa nos horários definidos.",
  },
  pausado: {
    title: "Lembrete em pausa",
    description: "Podes voltar a ativá-lo quando quiseres.",
  },
} satisfies Record<string, ToastMessage>;

/** Avisos que um ecrã pode pedir à lista através de `?aviso=`. */
export type Aviso = "guardado" | "eliminado";

export function avisoDe(value: string | string[] | undefined): Aviso | null {
  return value === "guardado" || value === "eliminado" ? value : null;
}
