export const metadata = {
  title: "O teu registo"
};
import { EntryDetail } from "@/features/bem-estar/components/entry-detail";
import { MoodEntryDetails } from "@/features/bem-estar/components/mood-entry";
import { ServerBoundary } from "@/features/bem-estar/components/server-boundary";
import { getRecord } from "@/lib/bem-estar/service";
import { presentEntry } from "@/lib/bem-estar/domain";
import { queryParams, type Search } from "@/lib/bem-estar/page-query";
export default function Page({
  params,
  searchParams
}: {
  params: Promise<{
    id: string;
  }>;
  searchParams: Search;
}) {
  return <ServerBoundary work={async () => {
    const entry = presentEntry(await getRecord((await params).id));
    const p = await queryParams(searchParams);
    return <EntryDetail entry={{
      id: entry.id,
      dateTimeLabel: entry.dateTimeLabel
    }} history={`/bem-estar/historico?${p}`}>
      <MoodEntryDetails entry={entry} />
    </EntryDetail>;
  }} />;
}
