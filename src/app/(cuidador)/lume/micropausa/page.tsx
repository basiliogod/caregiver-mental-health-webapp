
"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

import {
  PageHeader,
  Panel,
} from "@/components/data-display/primitives";

import { BreathingTimer } from "@/features/lume/components/breathing_timer";
import { MicropausaFeedback } from "@/features/lume/components/micropausa_feedback";

function ConteudoMicropausa() {
  const searchParams = useSearchParams();

  const conversaId =
    searchParams.get("conversaId") ?? undefined;

  const [concluida, setConcluida] = useState(false);

  function terminarMicropausa() {
    setConcluida(true);
  }

  return (
    <div className="form-container page-stack">
      <PageHeader
        title={
          concluida
            ? "Avaliação da micropausa"
            : "Micropausa guiada"
        }
      />

      <Panel>
        {!concluida ? (
          <BreathingTimer onFinish={terminarMicropausa} />
        ) : (
          <MicropausaFeedback conversaId={conversaId} />
        )}
      </Panel>
    </div>
  );
}

export default function MicropausaPage() {
  return (
    <Suspense
      fallback={
        <div className="form-container page-stack">
          <PageHeader title="Micropausa guiada" />

          <Panel>
            <p
              role="status"
              className="text-sm text-muted-foreground"
            >
              A carregar micropausa...
            </p>
          </Panel>
        </div>
      }
    >
      <ConteudoMicropausa />
    </Suspense>
  );
}
