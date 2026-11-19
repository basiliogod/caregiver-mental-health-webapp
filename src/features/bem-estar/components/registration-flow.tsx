"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  ActionLink,
  PageHeader,
  Panel,
} from "@/components/data-display/primitives";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { CATALOG } from "@/lib/bem-estar/catalog";
import { OTHER_CONTEXTS, type OtherContextDescriptions } from "@/lib/bem-estar/catalog";
import { createEntryAction } from "../actions";
import type { ContextId, EntryView, MoodScore, StressScore } from "../types";
import { ContextSelector, MoodSelector, StressSelector } from "./selectors";
import { MoodEntryDetails } from "./mood-entry";
import { ChevronLeft, CircleCheck } from "lucide-react";
import { suggestedContextGroup, visibleContexts } from "../context-suggestions";
export function RegistrationFlow({ catalog }: { catalog: Pick<typeof CATALOG, "moods" | "stress" | "contexts"> }) {
  const [, startTransition] = useTransition();
  const [step, setStep] = useState(1),
    [mood, setMood] = useState<MoodScore | null>(null),
    [stress, setStress] = useState<StressScore | null>(null);
  const [contexts, setContexts] = useState<ContextId[]>([]),
    [note, setNote] = useState(""),
    [pending, setPending] = useState(false),
    [error, setError] = useState<string | null>(null),
    [saved, setSaved] = useState<EntryView | null>(null);
  const heading = useRef<HTMLDivElement>(null);
  const [showAllContexts, setShowAllContexts] = useState(false);
  const [otherDescriptions, setOtherDescriptions] = useState<OtherContextDescriptions>({
    outroContextoPositivo: "",
    outroContextoNegativo: "",
  });
  const suggestedGroup = suggestedContextGroup(mood, stress);
  useEffect(() => {
    heading.current?.focus();
  }, [step, saved, error]);
  async function save() {
    if (mood === null || stress === null || pending) return;
    setPending(true);
    setError(null);
    try {
    const result = await createEntryAction({
      nivel: catalog.moods.find(option => option.value === mood)!.nivel,
      nivelStress: stress,
      tagsContexto: contexts,
      ...Object.fromEntries(OTHER_CONTEXTS.map(other => [
        other.field, contexts.includes(other.id) ? otherDescriptions[other.field] : null,
      ])),
      notasOpcionais: note,
    });
    if (result.ok) {
      setSaved(result.data);
    } else setError(result.error.message);
    } catch { setError("Não foi possível contactar o servidor. Tenta novamente."); }
    finally { setPending(false); }
  }
  return (
    <>
      <div className="form-container page-stack">
        <div ref={heading} tabIndex={-1} className="outline-none">
          {saved ? (
            <PageHeader
              title="Registo guardado!"
              description="Obrigado por reservares um momento para ti."
            />
          ) : error ? (
            <PageHeader
              title="Não foi possível guardar"
              description="Ocorreu um problema ao guardar o teu registo."
            />
          ) : (
            <>
              <p className="step-label">
                REGISTO DE BEM-ESTAR · PASSO {step}/3
              </p>
              <div
                className="step-track"
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={3}
                aria-valuenow={step}
                aria-label={`Passo ${step} de 3`}
              >
                {[1, 2, 3].map((n) => (
                  <span key={n} className={n <= step ? "complete" : ""} />
                ))}
              </div>
              <PageHeader
                title={
                  step === 1
                    ? "Como te sentes agora?"
                    : step === 2
                      ? "E o teu nível de stress?"
                      : "O que contribuiu?"
                }
                description={
                  step === 1
                    ? "Escolhe a opção que mais se aproxima de ti."
                    : step === 3
                      ? "Escolhe os contextos ou continua sem indicar."
                      : undefined
                }
              />
            </>
          )}
        </div>
        {saved ? (
          <>
            <p className="notice success" role="status">
              <CircleCheck className="ui-icon" aria-hidden="true" />
              Ficou tudo registado. Podes consultar a tua evolução quando
              quiseres.
            </p>
            <MoodEntryDetails entry={saved} />
            <div className="form-actions">
              <ActionLink
                href={`/bem-estar/evolucao?anchor=${saved.day}`}
              >
                Evolução
              </ActionLink>
              <ActionLink href={`/bem-estar/historico/${saved.id}`} secondary>
                Ver registo
              </ActionLink>
            </div>
            <ActionLink href="/bem-estar/historico" secondary>
              Histórico
            </ActionLink>
          </>
        ) : error ? (
          <>
            <div className="notice error" role="alert">
              <h2>Registo não guardado</h2>
              <p>{error}</p>
            </div>
            <Panel>
              <h2>O que podes fazer agora?</h2>
              <p className="quiet">
                Tenta novamente ou volta ao registo. O que preencheste continua
                disponível.
              </p>
            </Panel>
            <Button
              disabled={pending}
              onClick={() => {
                startTransition(async () => { await save(); });
              }}
            >
              {pending ? "A guardar…" : "Tentar novamente"}
            </Button>
            <Button variant="outline" onClick={() => setError(null)}>
              Voltar ao registo
            </Button>
          </>
        ) : (
          <form
            className="page-stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (step < 3) setStep(step + 1);
              else startTransition(async () => { await save(); });
            }}
          >
            {step === 1 && (
              <>
                <MoodSelector options={catalog.moods} value={mood} onChange={setMood} />
                <p className="notice">
                  Sem julgamentos. Podes sair sem guardar.
                </p>
              </>
            )}
            {step === 2 && (
              <>
                <StressSelector
                  options={catalog.stress}
                  value={stress}
                  onChange={setStress}
                />
                <p className="notice">
                  Esta escala representa como te sentes, não um diagnóstico.
                </p>
              </>
            )}
            {step === 3 && (
              <>
                <div id="registration-contexts">
                  <ContextSelector
                    options={visibleContexts(catalog.contexts, suggestedGroup, showAllContexts, contexts)}
                    value={contexts}
                    onChange={setContexts}
                    disabled={pending}
                    otherDescriptions={otherDescriptions}
                    onOtherDescriptionChange={(field, value) => setOtherDescriptions(previous => ({ ...previous, [field]: value }))}
                  />
                </div>
                {suggestedGroup !== null && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending}
                    aria-expanded={showAllContexts}
                    aria-controls="registration-contexts"
                    onClick={() => setShowAllContexts(value => !value)}
                  >
                    {showAllContexts ? "Ver sugestões" : "Ver todos os contextos"}
                  </Button>
                )}
                <Panel>
                  <label htmlFor="note">
                    <h2>Se quiseres, acrescenta uma nota</h2>
                  </label>
                  <Textarea
                    id="note"
                    value={note}
                    disabled={pending}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Escreve uma nota curta…"
                    className="min-h-20 rounded-xl bg-background"
                  />
                </Panel>
              </>
            )}
            <div className="form-actions">
              <Button
                type="submit"
                disabled={
                  pending ||
                  (step === 1 && mood === null) ||
                  (step === 2 && stress === null)
                }
              >
                {pending
                  ? "A guardar…"
                  : step < 3
                    ? "Continuar"
                    : "Guardar registo"}
              </Button>
              {step === 3 && (
                <ActionLink href="/bem-estar" secondary>
                  Cancelar
                </ActionLink>
              )}
            </div>
            {step > 1 && (
              <Button
                variant="ghost"
                type="button"
                disabled={pending}
                onClick={() => setStep(step - 1)}
              >
                <ChevronLeft className="ui-icon" aria-hidden="true" />
                Voltar ao passo anterior
              </Button>
            )}
          </form>
        )}
      </div>
    </>
  );
}
