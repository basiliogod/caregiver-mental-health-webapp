"use client";
import { useCallback, useEffect, useState } from "react";
import { Asset } from "./asset";

export interface ToastMessage {
  title: string;
  description: string;
  tone?: "success" | "error";
}

const TOAST_MS = 4000;

/** Estado de um pop-up de confirmação que se fecha sozinho. */
export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);
  const showToast = useCallback((next: ToastMessage) => setToast(next), []);
  return { toast, showToast };
}

/** Pop-up de feedback (P2 / Pop-up) acima da barra de navegação. */
export function Toast({ toast }: { toast: ToastMessage | null }) {
  if (!toast) return null;
  const error = toast.tone === "error";
  return (
    <div
      className={`app-toast ${error ? "error" : ""}`}
      role={error ? "alert" : "status"}
    >
      {!error && <Asset name="imgIconeSucesso" />}
      <div>
        <strong>{toast.title}</strong>
        <p>{toast.description}</p>
      </div>
    </div>
  );
}
