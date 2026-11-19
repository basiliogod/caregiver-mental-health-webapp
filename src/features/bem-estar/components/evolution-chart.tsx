"use client";

import type { ReactNode } from "react";
import { TimeSeriesChart } from "@/components/data-display/time-series-chart";
import type { ChartPoint } from "../types";
export function EvolutionChart({
  points,
  details
}: {
  points: (ChartPoint & {
    href: string;
  })[];
  details: Record<string, ReactNode>;
}) {
  return <TimeSeriesChart points={points} series={[{
    key: "mood",
    label: "Humor",
    color: "var(--chart-1)"
  }, {
    key: "stress",
    label: "Stress",
    color: "var(--chart-2)",
    dashed: true
  }]} onPointSelect={point => points.find(p => p.key === point.key)!.href} renderPointDetails={point => details[point.key]} />;
}
