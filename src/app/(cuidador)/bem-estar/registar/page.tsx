export const metadata = {
  title: "Registar como me sinto"
};
import { RegistrationFlow } from "@/features/bem-estar/components/registration-flow";
import { ServerBoundary } from "@/features/bem-estar/components/server-boundary";
import { getPreferences } from "@/lib/bem-estar/service";
import { CATALOG } from "@/lib/bem-estar/catalog";
export default function Page() {
  return <ServerBoundary work={async () => {
    await getPreferences();
    return <RegistrationFlow catalog={{
      moods: CATALOG.moods,
      stress: CATALOG.stress,
      contexts: CATALOG.contexts
    }} />;
  }} />;
}
