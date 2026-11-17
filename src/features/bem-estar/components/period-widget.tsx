"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { PeriodPreferencesSheet } from "./period-controls";
import { savePreferencesAction } from "../actions";
import type { navigation } from "@/lib/bem-estar/domain";
import type { PeriodPreferences } from "../types";
export function PeriodWidget({
  nav,
  preferences
}: {
  nav: ReturnType<typeof navigation>;
  preferences: PeriodPreferences;
}) {
  const [open, setOpen] = useState(false),
    [pending, startTransition] = useTransition();
  const path = usePathname(),
    router = useRouter();
  const visible = preferences.includes(nav.selection.period) ? preferences : [nav.selection.period, ...preferences.slice(1)];
  const choices = visible.map(value => nav.choices.find(c => c.value === value)!);
  return <div className="page-stack" aria-busy={pending}>
    <div className="row">
      <span>Períodos de análise</span>
      <Button variant="ghost" onClick={() => setOpen(true)}><SlidersHorizontal className="ui-icon" />Personalizar</Button>
    </div>
    <div className="period-tabs" role="group" aria-label="Período de análise">
      {choices.map(c => <Link key={c.value} href={`${path}?${c.query}`} aria-current={nav.selection.period === c.value ? "page" : undefined}>
        {c.short}
      </Link>)}
    </div>
    <div className="row">
      <Link className="action-link secondary" aria-label="Período anterior" href={`${path}?${nav.previous}`}>
        <ChevronLeft className="ui-icon" />
      </Link>
      <p className="text-center text-sm font-bold">
        {nav.label}
      </p>
      <Link className="action-link secondary" aria-label="Período seguinte" href={`${path}?${nav.next}`}>
        <ChevronRight className="ui-icon" />
      </Link>
    </div>
    <PeriodPreferencesSheet key={`${open}-${preferences.join()}`} open={open} onOpenChange={setOpen} value={preferences} catalog={nav.catalog} onSave={async values => {
      const result = await savePreferencesAction(values);
      if (!result.ok) return result.error.message;
      if (!values.includes(nav.selection.period)) startTransition(() => router.replace(`${path}?${nav.choices.find(c => c.value === values[0])!.query}`));
      return null;
    }} />
  </div>;
}
