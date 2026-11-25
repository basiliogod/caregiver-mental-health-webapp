"use client";
import { Switch } from "@/components/ui/switch";

/** Interruptor do design system (52×30): azul quando ligado, cinzento quando desligado. */
export function Interruptor({
  checked,
  onCheckedChange,
  label,
  disabled,
  className = "",
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  /** Variante de tamanho/cor (p. ex. "interruptor-tema", 56×32). */
  className?: string;
}) {
  return (
    <Switch
      className={`interruptor ${className}`}
      checked={checked}
      onCheckedChange={(next) => onCheckedChange(next)}
      aria-label={label}
      disabled={disabled}
    />
  );
}
