"use client";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

type BackButtonProps = { label?: string; className?: string } & (
  | { href: string; onClick?: never; disabled?: never }
  | { href?: never; onClick: () => void; disabled?: boolean }
);
export function BackButton({
  label = "Voltar",
  className = "",
  ...props
}: BackButtonProps) {
  const content = (
    <>
      <ChevronLeft className="ui-icon" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </>
  );
  return props.href !== undefined ? (
    <Link href={props.href} className={`back-button ${className}`}>
      {content}
    </Link>
  ) : (
    <Button
      variant="ghost"
      size="icon"
      type="button"
      disabled={props.disabled}
      onClick={props.onClick}
      aria-label={label}
      className={`back-button ${className}`}
    >
      <ChevronLeft className="ui-icon" aria-hidden="true" />
    </Button>
  );
}
