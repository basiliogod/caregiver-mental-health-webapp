"use client";
import { Switch } from "@/components/ui/switch";

/** Interruptor do design system (52×30): azul quando ligado, cinzento quando desligado. */
export function Interruptor({
  checked,
  onCheckedChange,
  label,
  disabled,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <Switch
      className="interruptor"
      checked={checked}
      onCheckedChange={(next) => onCheckedChange(next)}
      aria-label={label}
      disabled={disabled}
    />
  );
}
