"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function MonthSelector({
  value,
  active = true,
  onChange, navigation,
}: {
  navigation: { label: string; previous: string; next: string };
  value: string;
  active?: boolean;
  onChange: (date: string) => void;
}) {
  const label = navigation.label;
  return (
    <div
      className="month-selector"
      role="group"
      aria-label="Escolher mês em análise"
    >
      <Button
        variant="outline"
        size="icon"
        aria-label="Mês anterior"
        onClick={() =>
          onChange(navigation.previous)
        }
      >
        <ChevronLeft className="ui-icon" aria-hidden="true" />
      </Button>
      <Popover>
        <PopoverTrigger
          render={<Button variant="outline" className="capitalize" />}
        >
          {active ? label : "Escolher mês"}
        </PopoverTrigger>
        <PopoverContent aria-label="Selecionar mês">
          <label className="field">
            Mês e ano
            <input
              type="month"
              value={value.slice(0, 7)}
              onChange={(event) => {
                const date = `${event.target.value}-01`;
                if (/^\d{4}-\d{2}-01$/.test(date)) onChange(date);
              }}
            />
          </label>
        </PopoverContent>
      </Popover>
      <Button
        variant="outline"
        size="icon"
        aria-label="Mês seguinte"
        onClick={() =>
          onChange(navigation.next)
        }
      >
        <ChevronRight className="ui-icon" aria-hidden="true" />
      </Button>
    </div>
  );
}
