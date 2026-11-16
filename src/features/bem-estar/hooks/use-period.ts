"use client";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { INITIAL_SELECTION, PERIODS } from "../content";
import type { Period, PeriodSelection } from "../types";
import { calendarDate, dateKey, dayKey, isDateKey } from "../selectors";
export function usePeriod(defaultPeriod: Period = INITIAL_SELECTION.period) {
  const [today, setToday] = useState<string | null>(null);
  const [demonstration, setDemonstration] = useState(false);
  useEffect(() => {
    void Promise.resolve().then(() => {
      setToday(dayKey(new Date().toISOString()));
      const scenario = new URLSearchParams(window.location.search).get(
        "scenario",
      );
      setDemonstration(
        process.env.NODE_ENV === "development" &&
          scenario !== "live" &&
          (!!scenario ||
            !!window.sessionStorage.getItem("cqc.wellbeing.scenario")),
      );
    });
  }, []);
  const params = useSearchParams(),
    router = useRouter(),
    pathname = usePathname();
  const requested = params.get("period");
  const period =
    PERIODS.find((p) => p.value === requested)?.value ?? defaultPeriod;
  const needsToday =
    !demonstration || (period !== "week" && period !== "fortnight");
  const fallback = needsToday
    ? (today ?? INITIAL_SELECTION.anchor)
    : INITIAL_SELECTION.anchor;
  const rangeFrom = params.get("from");
  const rangeAnchor = rangeFrom && isDateKey(rangeFrom) ? rangeFrom : null;
  const anchor = params.get("anchor") ?? rangeAnchor ?? fallback;
  const validAnchor =
    /^\d{4}-\d{2}-\d{2}$/.test(anchor) &&
    Number.isFinite(calendarDate(anchor).getTime()) &&
    dateKey(calendarDate(anchor)) === anchor;
  const selection: PeriodSelection = {
    period,
    anchor: validAnchor ? anchor : fallback,
  };
  function query(next = selection) {
    const search = new URLSearchParams(params);
    search.delete("from");
    search.delete("to");
    search.delete("scope");
    search.set("period", next.period);
    search.set("anchor", next.anchor);
    return search.toString();
  }
  return {
    selection,
    ready:
      !needsToday ||
      (validAnchor && (!!params.get("anchor") || !!rangeAnchor)) ||
      today !== null,
    query,
    setSelection: (next: PeriodSelection) =>
      router.replace(`${pathname}?${query(next)}`, { scroll: false }),
  };
}
