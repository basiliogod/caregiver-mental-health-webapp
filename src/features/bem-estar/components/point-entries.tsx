import Link from "next/link";
import { formatDate } from "../selectors";
import { levelStyle } from "../colors";
import type { MoodEntry } from "../types";

export function PointEntries({
  entries,
  query,
}: {
  entries: readonly MoodEntry[];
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
              {formatDate(entry.recordedAt, {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
            <div className="badge-list">
              <span
                className="level-badge"
                style={levelStyle("mood", entry.mood)}
              >
                Humor {entry.mood}/5
              </span>
              <span
                className="level-badge"
                style={levelStyle("stress", entry.stress)}
              >
                Stress {entry.stress}/5
              </span>
            </div>
            {entry.note && <p className="tooltip-note">{entry.note}</p>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
