"use client";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { SunMoon } from "lucide-react";
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Alternar tema claro e escuro"
      title="Alternar tema"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <SunMoon className="ui-icon" aria-hidden="true" />
    </Button>
  );
}
