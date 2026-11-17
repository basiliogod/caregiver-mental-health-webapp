import { DayDetail } from "@/features/bem-estar/components/day-detail";
import { Suspense } from "react";
import { DataState } from "@/components/data-display/primitives";

export default function Page(props: { params: Promise<{ date: string }> }) {
  return (
    <Suspense fallback={<DataState state="loading" />}>
      <Detail {...props} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  return <DayDetail date={date} />;
}
