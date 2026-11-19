export const metadata = {
  title: "Detalhe do dia"
};
import { DayDetail } from "@/features/bem-estar/components/day-detail";
import { ServerBoundary } from "@/features/bem-estar/components/server-boundary";
import { pageData } from "@/lib/bem-estar/service";
import { invalid } from "@/lib/bem-estar/domain";
import { isDateKey } from "@/features/bem-estar/selectors";
import { queryParams, type Search } from "@/lib/bem-estar/page-query";
export default function Page({
  params,
  searchParams
}: {
  params: Promise<{
    date: string;
  }>;
  searchParams: Search;
}) {
  return <ServerBoundary work={async () => {
    const {
      date
    } = await params;
    if (!isDateKey(date)) invalid("Data inválida.");
    const p = await queryParams(searchParams);
    p.set("from", date);
    p.set("to", date);
    const w = new URLSearchParams({
      period: "week",
      anchor: date
    });
    const [day, week] = await Promise.all([pageData(p), pageData(w)]);
    return <DayDetail date={date} day={day} week={week} />;
  }} />;
}
