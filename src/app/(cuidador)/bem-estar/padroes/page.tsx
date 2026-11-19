export const metadata = {
  title: "Padrões do período"
};
import { Patterns } from "@/features/bem-estar/components/patterns";
import { ServerBoundary } from "@/features/bem-estar/components/server-boundary";
import { pageData } from "@/lib/bem-estar/service";
import { queryParams, type Search } from "@/lib/bem-estar/page-query";
export default function Page({
  searchParams
}: {
  searchParams: Search;
}) {
  return <ServerBoundary work={async () => {
    const p = await queryParams(searchParams);
    return <Patterns data={await pageData(p, "week")} />;
  }} />;
}
