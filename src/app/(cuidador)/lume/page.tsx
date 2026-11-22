
import { Suspense } from "react";

import {
  PageHeader,
  Panel,
} from "@/components/data-display/primitives";

import { LumeChat } from "@/features/lume/components/lume-chat";

export default function Page() {
  return (
    <div className="form-container page-stack">
      <PageHeader title="Lume" />

      <Panel>
        <Suspense
          fallback={
            <p
              role="status"
              className="text-sm text-muted-foreground"
            >
              A carregar o Lume...
            </p>
          }
        >
          <LumeChat />
        </Suspense>
      </Panel>
    </div>
  );
}
