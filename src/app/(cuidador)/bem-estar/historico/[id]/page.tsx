import { EntryDetail } from "@/features/bem-estar/components/entry-detail";
import { Suspense } from "react";
import { DataState } from "@/components/data-display/primitives";

export default function Page(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<DataState state="loading" />}>
      <Detail {...props} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EntryDetail id={id} />;
}
