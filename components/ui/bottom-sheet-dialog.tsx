"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";

interface BottomSheetDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  titleId: string;
  closeLabel?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

/**
 * Reusable accessible modal that slides up from the bottom on mobile
 * and centers cleanly on larger screens.
 */
export function BottomSheetDialog({
  open,
  onClose,
  title,
  titleId,
  closeLabel = "Close dialog",
  maxWidthClass = "max-w-md",
  children,
}: BottomSheetDialogProps) {
  React.useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/25 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "animate-sheet-up max-h-[90dvh] w-full overflow-y-auto rounded-t-2xl border border-border bg-card px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-2xl sm:p-5",
          maxWidthClass
        )}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-border sm:hidden"
        />

        <div className="mb-4 flex items-center justify-between">
          <h2 id={titleId} className="text-base font-semibold sm:text-lg">
            {title}
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label={closeLabel}
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {children}
      </div>
    </div>
  );
}
