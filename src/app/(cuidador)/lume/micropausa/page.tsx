
"use client";

import { Suspense, useLayoutEffect, useState } from "react";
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
  const [tentativa, setTentativa] = useState(0);

  // Com cacheComponents, sair da página só a esconde (Activity) e o estado ficava guardado:
  // uma nova micropausa abria na avaliação anterior. Ao esconder, recomeça do zero.
  useLayoutEffect(
    () => () => {
      setConcluida(false);
      setTentativa((t) => t + 1);
    },
    [],
  );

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

      <Panel key={tentativa}>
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
