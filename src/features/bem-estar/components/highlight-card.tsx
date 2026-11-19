import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Panel } from "@/components/data-display/primitives";
import { formatDate } from "../selectors";
import type { Highlight } from "../types";
import { LevelMetric } from "./level-metric";

export function HighlightCard({
  highlight,
  href,
}: {
  highlight: Highlight;
  href: string;
}) {
  return (
    <Panel className="highlight-card">
      <h3 className="quiet highlight-title">{highlight.title}</h3>
      <LevelMetric kind={highlight.field} score={highlight.score} />
      <time dateTime={highlight.day} className="quiet highlight-date">
        {formatDate(highlight.day)}
      </time>
      <Link
        className="link-text highlight-link"
        href={href}
        aria-label={`Ver todos: ${highlight.title}`}
      >
        Ver todos ({highlight.dayCount})
        <ChevronRight className="ui-icon" aria-hidden="true" />
      </Link>
    </Panel>
  );
}
