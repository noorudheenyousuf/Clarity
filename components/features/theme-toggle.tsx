"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const current = mounted ? (theme ?? "system") : "system";

  const options = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ] as const;

  if (compact) {
    const nextTheme =
      current === "light" ? "dark" : current === "dark" ? "system" : "light";
    const ActiveIcon =
      current === "light" ? Sun : current === "dark" ? Moon : Monitor;

    return (
      <button
        type="button"
        onClick={() => setTheme(nextTheme)}
        aria-label={`Theme: ${current}. Click to switch.`}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-surface"
      >
        <ActiveIcon className="h-4 w-4" />
        <span className="capitalize">{current}</span>
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-subtle p-1"
    >
      {options.map(({ value, label, icon: Icon }) => {
        const active = current === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(value)}
            className={cn(
              "flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-surface hover:text-foreground"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface HeaderSunThemeToggleProps {
  variant?: "default" | "onPrimary";
}

/**
 * Header dark/light mode toggle that always renders only a Sun SVG icon.
 */
export function HeaderSunThemeToggle({
  variant = "default",
}: HeaderSunThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors",
        variant === "onPrimary"
          ? "border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20"
          : "border-border bg-subtle text-foreground hover:bg-surface"
      )}
    >
      <Sun className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}
