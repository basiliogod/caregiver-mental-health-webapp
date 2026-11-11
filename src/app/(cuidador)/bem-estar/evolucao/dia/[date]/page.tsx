import { DayDetail } from "@/features/bem-estar/components/day-detail";
export default async function Page({
  params,
}: {
  params: Promise<{ date: string }>;
}) {
  const { date } = await params;
  return <DayDetail date={date} />;
}
