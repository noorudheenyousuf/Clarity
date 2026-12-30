"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";

/** Open sheets, newest last, so Escape closes only the one on top. */
const openSheets: symbol[] = [];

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
 * Reusable accessible modal that slides up from the bottom on mobile,
 * adapts to `window.visualViewport` so action buttons stay visible above the
 * mobile soft keyboard, and centers cleanly on larger screens.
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
  const [viewportStyle, setViewportStyle] =
    React.useState<React.CSSProperties>({});

  const sheetId = React.useRef(Symbol("sheet"));
  React.useEffect(() => {
    if (!open) return;
    const id = sheetId.current;
    openSheets.push(id);
    return () => {
      openSheets.splice(openSheets.indexOf(id), 1);
    };
  }, [open]);

  React.useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && openSheets.at(-1) === sheetId.current) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);

    const vv = window.visualViewport;
    function syncViewport() {
      if (!vv) return;
      // Keep the overlay bound to the visible area above the mobile keyboard
      setViewportStyle({
        height: `${vv.height}px`,
        top: `${vv.offsetTop}px`,
        bottom: "auto",
      });
    }

    if (vv) {
      syncViewport();
      vv.addEventListener("resize", syncViewport);
      vv.addEventListener("scroll", syncViewport);
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (vv) {
        vv.removeEventListener("resize", syncViewport);
        vv.removeEventListener("scroll", syncViewport);
      }
      setViewportStyle({});
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      style={viewportStyle}
      className="fixed inset-x-0 top-0 bottom-0 z-50 flex items-end justify-center bg-foreground/25 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "animate-sheet-up max-h-[88%] w-full overflow-y-auto rounded-t-2xl border border-border bg-card px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:max-h-[90dvh] sm:rounded-2xl sm:p-5",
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
