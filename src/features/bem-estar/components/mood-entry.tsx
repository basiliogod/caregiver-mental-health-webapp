import Link from "next/link";
import { Panel } from "@/components/data-display/primitives";
import { Asset } from "@/components/layout/asset";
import { contextLabel, DISCLAIMER, MOODS, STRESS } from "../content";
import { formatDate } from "../selectors";
import type { MoodEntry } from "../types";
import { levelStyle } from "../colors";
import { ChevronRight, Heart } from "lucide-react";

export function EntryMetrics({
  entry,
  large = false,
}: {
  entry: MoodEntry;
  large?: boolean;
}) {
  const mood = MOODS[entry.mood - 1];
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
              <b>{STRESS[entry.stress - 1].label}</b>
            </>
          ) : (
            <b>
              {STRESS[entry.stress - 1].label} · {entry.stress}/5
            </b>
          )}
        </div>
      </div>
    </div>
  );
}
export function EntryContexts({ entry }: { entry: MoodEntry }) {
  return (
    <div className="badge-list">
      {entry.contextIds.length ? (
        entry.contextIds.map((id) => (
          <span key={id} className="badge">
            {contextLabel(id)}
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
  entry: MoodEntry;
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
  entry: MoodEntry;
  href: string;
}) {
  return (
    <Link
      href={href}
      aria-label={`Ver registo de ${formatDate(entry.recordedAt, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}`}
    >
      <Panel className="entry-card">
        <div className="row">
          <h2>
            {formatDate(entry.recordedAt, {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </h2>
          <ChevronRight className="ui-icon" aria-hidden="true" />
        </div>
        <EntryMetrics entry={entry} />
        <p className="quiet">
          {entry.contextIds.length
            ? entry.contextIds.map(contextLabel).join(" · ")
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
