"use client";
import { DataState } from "@/components/data-display/primitives";
import { useWellbeing } from "../hooks/use-wellbeing";
export function DataBoundary({ children }: { children: React.ReactNode }) {
  const { loading, error, refresh } = useWellbeing();
  if (loading) return <DataState state="loading" />;
  if (error)
    return (
      <DataState
        state="error"
        description={error.message}
        onRetry={() => {
          void refresh();
        }}
      />
    );
  return children;
}
