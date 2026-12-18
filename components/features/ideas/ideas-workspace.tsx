"use client";

import * as React from "react";
import {
  ArrowRightCircle,
  Lightbulb,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { inboxItemCreateSchema } from "@/lib/domain/schemas";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { FocusHeader } from "@/components/features/focus-header";
import { BidiText } from "@/components/ui/bidi-text";
import { BottomSheetDialog } from "@/components/ui/bottom-sheet-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { InboxItem } from "@/types";

export function IdeasWorkspace() {
  const {
    loading,
    error,
    inboxItems,
    todayStr,
    createInboxItem,
    markInboxItemConverted,
    deleteInboxItem,
    createTask,
    createGoal,
  } = useClarity();

  const [newSheetOpen, setNewSheetOpen] = React.useState(false);
  const [ideaText, setIdeaText] = React.useState("");
  const [addingIdea, setAddingIdea] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [convertingIdea, setConvertingIdea] = React.useState<InboxItem | null>(
    null
  );
  const [convertKind, setConvertKind] = React.useState<"Task" | "Goal">("Task");
  const [convertDate, setConvertDate] = React.useState(todayStr);
  const [converting, setConverting] = React.useState(false);

  const activeIdeas = React.useMemo(
    () => inboxItems.filter((i) => !i.deleted_at && !i.archived),
    [inboxItems]
  );

  async function handleAddIdea(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const parsed = inboxItemCreateSchema.safeParse({
      text: ideaText,
      type: "note",
    });
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Please write an idea first."
      );
      return;
    }

    setAddingIdea(true);
    try {
      await createInboxItem(parsed.data);
      setIdeaText("");
      setNewSheetOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save idea."
      );
    } finally {
      setAddingIdea(false);
    }
  }

  async function handleConvertIdea(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!convertingIdea) return;
    setConverting(true);
    try {
      if (convertKind === "Task") {
        await createTask({
          title: convertingIdea.text,
          scheduled_date: convertDate.trim() || null,
          priority: "medium",
        });
      } else {
        await createGoal({
          title: convertingIdea.text,
          priority: "medium",
          status: "active",
        });
      }
      await markInboxItemConverted(
        convertingIdea.id,
        convertKind.toLowerCase()
      );
      setConvertingIdea(null);
    } finally {
      setConverting(false);
    }
  }

  return (
    <div className="w-full min-w-0 overflow-x-hidden">
      <FocusHeader title="Ideas" subtitle="Capture now, organize later" />

      <div className="px-4 pt-6 pb-8 md:px-0">
        <section className="rounded-[20px] border border-[#D8CEFF] bg-[#F3F0FF] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.06),0_8px_20px_rgba(124,92,191,0.12)] dark:border-[#3A346B] dark:bg-[#1E1B38]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[#4C3585] dark:text-[#DDD6FE]">
              <Lightbulb className="h-5 w-5 text-[#7C5CBF] dark:text-[#C4B5FD]" />
              <span>Saved ideas</span>
            </h2>
            <span className="rounded-full bg-[#E2DCFF] px-2.5 py-0.5 text-xs font-semibold text-[#4C3585] dark:bg-[#3A346B] dark:text-[#DDD6FE]">
              {activeIdeas.length}
            </span>
          </div>
          <p className="mt-1 text-[13px] text-[#6B5B95] dark:text-[#A59BC8]">
            Capture an idea now; turn it into a task or goal when you are ready.
          </p>

          <div className="mt-4 space-y-2.5">
            {loading ? (
              <p className="py-6 text-center text-sm text-[#6B5B95] dark:text-[#A59BC8]">
                Loading ideas...
              </p>
            ) : error ? (
              <p className="py-4 text-center text-sm text-danger">{error}</p>
            ) : activeIdeas.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#6B5B95] dark:text-[#A59BC8]">
                No ideas yet. Tap + to add one.
              </p>
            ) : (
              activeIdeas.map((idea) => (
                <div
                  key={idea.id}
                  className="flex items-center gap-2.5 rounded-2xl border border-[#E2DCFF] bg-white/95 p-3 dark:border-[#433C7A] dark:bg-[#28244A]"
                >
                  <BidiText
                    text={idea.text}
                    className="min-w-0 flex-1 text-[15px] break-words"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setConvertingIdea(idea);
                      setConvertKind("Task");
                      setConvertDate(todayStr);
                    }}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-[#EDE9FE] px-3 text-[13px] font-semibold text-[#5B3EA6] dark:bg-[#3A346B] dark:text-[#DDD6FE]"
                  >
                    <ArrowRightCircle className="h-4 w-4" />
                    Convert
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteInboxItem(idea.id)}
                    aria-label="Delete idea"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:text-danger"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Floating "+" Button to capture a new Idea */}
      <button
        type="button"
        onClick={() => {
          setFormError(null);
          setIdeaText("");
          setNewSheetOpen(true);
        }}
        aria-label="New idea"
        className="fixed right-4 bottom-24 z-30 flex h-[54px] w-[54px] items-center justify-center rounded-[18px] bg-[#7C5CBF] text-white shadow-[0_8px_18px_rgba(124,92,191,0.45)] transition-transform hover:opacity-95 active:scale-95 md:right-8 md:bottom-8"
      >
        <Plus className="h-7 w-7" />
      </button>

      {/* New Idea Bottom Sheet */}
      <BottomSheetDialog
        open={newSheetOpen}
        onClose={() => setNewSheetOpen(false)}
        title="New idea"
        titleId="new-idea-sheet-title"
        closeLabel="Close idea sheet"
      >
        <form onSubmit={handleAddIdea} autoComplete="off" className="space-y-4">
          {formError && (
            <p className="rounded-xl border border-danger/30 bg-danger/10 p-2.5 text-xs text-danger">
              {formError}
            </p>
          )}
          <textarea
            autoFocus
            value={ideaText}
            onChange={(e) => setIdeaText(e.target.value)}
            placeholder="Write an idea..."
            dir="auto"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            data-lpignore="true"
            data-1p-ignore="true"
            data-bwignore="true"
            data-form-type="other"
            className="min-h-[110px] w-full resize-y rounded-2xl border border-[#D8CEFF] bg-subtle px-3.5 py-3 text-[15px] text-foreground outline-none focus:border-[#7C5CBF]"
          />
          <div className="flex gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setNewSheetOpen(false)}
              className="h-12 flex-1 rounded-full"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={addingIdea || !ideaText.trim()}
              className="h-12 flex-1 rounded-full bg-[#7C5CBF] text-white hover:bg-[#6A4CAF]"
            >
              {addingIdea && <Loader2 className="h-4 w-4 animate-spin" />}
              Save idea
            </Button>
          </div>
        </form>
      </BottomSheetDialog>

      {/* Convert Idea Bottom Sheet */}
      <BottomSheetDialog
        open={Boolean(convertingIdea)}
        onClose={() => setConvertingIdea(null)}
        title="Convert idea"
        titleId="convert-idea-title"
        closeLabel="Close convert sheet"
      >
        {convertingIdea && (
          <form onSubmit={handleConvertIdea} autoComplete="off" className="space-y-4">
            <div className="rounded-xl border border-border bg-subtle p-3 text-[15px] text-muted-foreground">
              <BidiText text={convertingIdea.text} />
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-2xl border border-border bg-subtle p-1">
              {(["Task", "Goal"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setConvertKind(k)}
                  className={cn(
                    "min-h-[42px] rounded-xl text-sm font-semibold transition-colors",
                    convertKind === k
                      ? "bg-accent text-white"
                      : "text-muted-foreground"
                  )}
                >
                  {k}
                </button>
              ))}
            </div>

            {convertKind === "Task" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="convert-idea-date"
                  className="block text-[13px] text-muted-foreground"
                >
                  Date (optional)
                </label>
                <Input
                  id="convert-idea-date"
                  type="date"
                  dir="ltr"
                  value={convertDate}
                  onChange={(e) => setConvertDate(e.target.value)}
                  className="h-12 rounded-2xl"
                />
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConvertingIdea(null)}
                className="h-12 flex-1 rounded-2xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={converting}
                className="h-12 flex-1 rounded-2xl bg-accent text-white"
              >
                {converting && <Loader2 className="h-4 w-4 animate-spin" />}
                Save
              </Button>
            </div>
          </form>
        )}
      </BottomSheetDialog>
    </div>
  );
}
