"use client";
import { DataState } from "@/components/data-display/primitives";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <DataState
      state="error"
      description="Ocorreu um problema ao apresentar esta página."
      onRetry={reset}
    />
  );
}
