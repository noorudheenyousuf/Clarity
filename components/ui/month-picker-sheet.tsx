"use client";

import * as React from "react";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getMonthGridDates, navigatePlannerDate } from "@/lib/domain/planner";
import { cn } from "@/lib/utils/cn";
import { BottomSheetDialog } from "@/components/ui/bottom-sheet-dialog";
import { useSwipe } from "@/components/ui/use-swipe";

interface MonthPickerSheetProps {
  open: boolean;
  onClose: () => void;
  selectedDate: string;
  todayStr: string;
  /** Days that have tasks, marked with a dot. */
  markedDates?: ReadonlySet<string>;
  onSelect: (date: string) => void;
  /** Shows a "Clear date" button when given. */
  onClear?: () => void;
}

const toDate = (value: string) => new Date(`${value}T00:00:00`);

export function MonthPickerSheet({
  open,
  onClose,
  selectedDate,
  todayStr,
  markedDates,
  onSelect,
  onClear,
}: MonthPickerSheetProps) {
  const [anchor, setAnchor] = React.useState(selectedDate || todayStr);

  React.useEffect(() => {
    if (open) setAnchor(selectedDate || todayStr);
  }, [open, selectedDate, todayStr]);

  const month = anchor.slice(0, 7);
  const step = (direction: "prev" | "next") =>
    setAnchor((prev) => navigatePlannerDate(prev, "month", direction));
  const swipe = useSwipe(step);
  const arrow =
    "flex h-11 w-11 items-center justify-center rounded-2xl bg-subtle";

  return (
    <BottomSheetDialog
      open={open}
      onClose={onClose}
      title="Choose a date"
      titleId="month-picker-title"
      closeLabel="Close calendar"
    >
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => step("prev")}
          className={arrow}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span aria-live="polite" className="text-base font-bold">
          {format(toDate(anchor), "MMMM yyyy")}
        </span>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => step("next")}
          className={arrow}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <div {...swipe} className="grid touch-pan-y grid-cols-7 gap-1 text-center">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <span key={i} className="py-1 text-xs font-semibold text-muted-foreground">
            {d}
          </span>
        ))}
        {getMonthGridDates(anchor).map((date) => (
          <button
            key={date}
            type="button"
            aria-label={format(toDate(date), "d MMMM yyyy")}
            aria-pressed={date === selectedDate}
            onClick={() => {
              onSelect(date);
              onClose();
            }}
            className={cn(
              "flex h-11 flex-col items-center justify-center rounded-2xl text-sm font-semibold",
              !date.startsWith(month) && "text-muted-foreground/50",
              date === todayStr && "text-primary",
              date === selectedDate && "bg-accent text-white"
            )}
          >
            {toDate(date).getDate()}
            <i
              className={cn(
                "h-1 w-1 rounded-full",
                markedDates?.has(date) ? "bg-[#8FA9F5]" : "bg-transparent"
              )}
            />
          </button>
        ))}
      </div>

      {onClear && (
        <button
          type="button"
          onClick={() => {
            onClear();
            onClose();
          }}
          className="mt-3 min-h-[46px] w-full rounded-2xl bg-danger/10 text-sm font-semibold text-danger"
        >
          Clear date
        </button>
      )}
    </BottomSheetDialog>
  );
}
