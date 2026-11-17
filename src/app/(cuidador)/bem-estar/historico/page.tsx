export const metadata = {
  title: "Registos emocionais"
};
import { History } from "@/features/bem-estar/components/history";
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
    return <History data={await pageData(p, "month")} query={p.toString()} />;
  }} />;
}
