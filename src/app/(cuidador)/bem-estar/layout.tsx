import { Suspense } from "react";
import { DataState } from "@/components/data-display/primitives";
export default function Layout({
  children
}: {
  children: React.ReactNode;
}) {
  return <Suspense fallback={<DataState state="loading" />}>
    {children}
  </Suspense>;
}
