"use client";

import { DataState } from "@/components/data-display/primitives";
export default function ErrorPage({
  reset
}: {
  reset: () => void;
}) {
  return <DataState state="error" description="Não foi possível carregar os dados. Tenta novamente." onRetry={reset} />;
}
