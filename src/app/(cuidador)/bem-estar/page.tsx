export const metadata = {
  title: "O teu bem-estar"
};
import { Overview } from "@/features/bem-estar/components/overview";
import { ServerBoundary } from "@/features/bem-estar/components/server-boundary";
import { latestRecord } from "@/lib/bem-estar/service";
import { presentEntry } from "@/lib/bem-estar/domain";
export default function Page() {
  return <ServerBoundary work={async () => {
    const r = await latestRecord();
    return <Overview latest={r ? presentEntry(r) : null} />;
  }} />;
}
