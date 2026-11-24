import { PageHeader, Panel } from "@/components/data-display/primitives";
import { MemoriaGestao } from "@/features/lume/components/memoria-gestao";

export default function Page() {
  return (
    <div className="form-container page-stack">
      <PageHeader title="Memória do Lume" />

      <Panel>
        <MemoriaGestao />
      </Panel>
    </div>
  );
}
