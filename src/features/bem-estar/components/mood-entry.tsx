import Link from "next/link";
import { Panel } from "@/components/data-display/primitives";
import { Asset } from "@/components/layout/asset";
import { DISCLAIMER } from "../presentation";
import type { EntryView } from "../types";
import { levelStyle } from "../colors";
import { ChevronRight, Heart } from "lucide-react";

export function EntryMetrics({
  entry,
  large = false,
}: {
  entry: EntryView;
  large?: boolean;
}) {
  const mood = { asset: entry.moodAsset, label: entry.moodLabel };
  return (
    <div className="entry-metrics">
      <div
        className={large ? "metric-large" : "metric"}
        style={levelStyle("mood", entry.mood)}
      >
        {!large && (
          <span className="metric-icon">
            <span>
              <Asset name={mood.asset} />
            </span>
          </span>
        )}
        <div className="metric-text">
          <span className={large ? "quiet" : "caption"}>Humor</span>
          {large && <strong>{entry.mood}/5</strong>}
          <b>{mood.label}</b>
        </div>
      </div>
      <div
        className={large ? "metric-large" : "metric"}
        style={levelStyle("stress", entry.stress)}
      >
        {!large && (
          <span
            className="stress-disc"
            style={{ background: "var(--level-background)" }}
          >
            {entry.stress}
          </span>
        )}
        <div className="metric-text">
          <span className={large ? "quiet" : "caption"}>Stress</span>
          {large ? (
            <>
              <strong>{entry.stress}/5</strong>
              <b>{entry.stressLabel}</b>
            </>
          ) : (
            <b>
              {entry.stressLabel} · {entry.stress}/5
            </b>
          )}
        </div>
      </div>
    </div>
  );
}
export function EntryContexts({ entry }: { entry: EntryView }) {
  return (
    <div className="badge-list">
      {entry.contextIds.length ? (
        entry.contextLabels.map((label) => (
          <span key={label} className="badge">
            {label}
          </span>
        ))
      ) : (
        <p className="quiet">Não indicado</p>
      )}
    </div>
  );
}
export function MoodEntryDetails({
  entry,
  actions,
}: {
  entry: EntryView;
  actions?: React.ReactNode;
}) {
  return (
    <>
      <EntryMetrics entry={entry} large />
      <Panel>
        <h2>O que contribuiu?</h2>
        <EntryContexts entry={entry} />
      </Panel>
      <Panel>
        <h2>Nota pessoal</h2>
        <p className="quiet whitespace-pre-wrap break-words">
          {entry.note || "Não foi acrescentada nenhuma nota a este registo."}
        </p>
      </Panel>
      <p className="notice icon-text">
        <Heart className="ui-icon" aria-hidden="true" />
        {DISCLAIMER}
      </p>
      {actions}
    </>
  );
}
export function MoodEntryCard({
  entry,
  href,
}: {
  entry: EntryView;
  href: string;
}) {
  return (
    <Link
      href={href}
      aria-label={`Ver registo de ${entry.dateTimeLabel}`}
    >
      <Panel className="entry-card">
        <div className="row">
          <h2>
            {entry.dateTimeLabel}
          </h2>
          <ChevronRight className="ui-icon" aria-hidden="true" />
        </div>
        <EntryMetrics entry={entry} />
        <p className="quiet">
          {entry.contextIds.length
            ? entry.contextLabels.join(" · ")
            : "Não indicado"}
        </p>
        <span className="link-text self-end">
          Ver detalhe
          <ChevronRight className="ui-icon" aria-hidden="true" />
        </span>
      </Panel>
    </Link>
  );
}
