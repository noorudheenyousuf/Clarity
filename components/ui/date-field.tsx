"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { format } from "date-fns";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { MonthPickerSheet } from "@/components/ui/month-picker-sheet";

interface DateFieldProps {
  id: string;
  label: string;
  /** YYYY-MM-DD, or "" for no date. */
  value: string;
  todayStr: string;
  onChange: (value: string) => void;
}

/** Date button that opens the app's own calendar, with a "Clear date" action. */
export function DateField({
  id,
  label,
  value,
  todayStr,
  onChange,
}: DateFieldProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        type="button"
        id={id}
        aria-haspopup="dialog"
        onClick={() => {
          // Put the keyboard away before the calendar slides up.
          (document.activeElement as HTMLElement | null)?.blur();
          setOpen(true);
        }}
        className="flex h-12 w-full items-center justify-between gap-2 rounded-2xl border border-border bg-card px-3.5 text-sm font-medium"
      >
        <span className={cn("truncate", !value && "text-muted-foreground")}>
          {value
            ? format(new Date(`${value}T00:00:00`), "d MMM yyyy")
            : "No date"}
        </span>
        <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
        <span className="sr-only">{label}</span>
      </button>

      {/* In a portal so the calendar is not nested inside the caller's form. */}
      {open &&
        createPortal(
          <MonthPickerSheet
            open
            onClose={() => setOpen(false)}
            selectedDate={value}
            todayStr={todayStr}
            onSelect={onChange}
            onClear={value ? () => onChange("") : undefined}
          />,
          document.body
        )}
    </>
  );
}
