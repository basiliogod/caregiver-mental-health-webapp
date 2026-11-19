import Link from "next/link";
import type { EntryView } from "../types";
import { LevelMetric } from "./level-metric";

export function PointEntries({
  entries,
  query,
}: {
  entries: readonly EntryView[];
  query: string;
}) {
  return (
    <ul className="point-entries" aria-label="Registos do ponto">
      {entries.map((entry) => (
        <li key={entry.id} data-entry-id={entry.id}>
          <Link
            className="point-entry-link"
            href={`/bem-estar/historico/${entry.id}?${query}`}
          >
            <time dateTime={entry.recordedAt}>
              {entry.dateTimeLabel}
            </time>
            <div className="point-entry-metrics">
              <LevelMetric kind="mood" score={entry.mood} showMetric size="compact" />
              <LevelMetric kind="stress" score={entry.stress} showMetric size="compact" />
            </div>
            {entry.note && <p className="tooltip-note">{entry.note}</p>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
