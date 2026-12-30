"use client";

import * as React from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Loader2,
  X,
} from "lucide-react";
import { formatDisplayDate } from "@/lib/domain/dates";
import { inboxItemCreateSchema } from "@/lib/domain/schemas";
import { cn } from "@/lib/utils/cn";
import { useAddAction } from "@/components/features/add-action";
import { useClarity } from "@/components/features/clarity-provider";
import { FocusHeader } from "@/components/features/focus-header";
import { BidiText } from "@/components/ui/bidi-text";
import { BottomSheetDialog } from "@/components/ui/bottom-sheet-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PlainTextInput } from "@/components/ui/plain-text-input";
import type { InboxItem } from "@/types";

const IDEA_TINTS = [
  "bg-[#EEE9FF] dark:bg-[#28244A]",
  "bg-[#E3F5EC] dark:bg-[#143126]",
  "bg-[#FDF0DF] dark:bg-[#3A2812]",
  "bg-[#FDE8ED] dark:bg-[#3A1C28]",
  "bg-[#E6F0FF] dark:bg-[#1B2C4D]",
];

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

  const inputRef = React.useRef<HTMLDivElement>(null);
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

  useAddAction(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    inputRef.current?.focus();
  });

  async function handleAddIdea(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (addingIdea) return;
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
    <div className="w-full min-w-0">
      <FocusHeader title="Ideas" eyebrow={`${activeIdeas.length} saved`} />

      <div className="px-5 pt-5 pb-4 md:px-0">
        <form
          onSubmit={handleAddIdea}
          className="focus-card flex items-end gap-2 py-2 pr-2 pl-4"
        >
          <PlainTextInput
            ref={inputRef}
            aria-label="New idea"
            placeholder="Write an idea..."
            multiline
            maxLength={2000}
            value={ideaText}
            onChange={setIdeaText}
            className="max-h-40 flex-1 overflow-y-auto py-2 text-[15px]"
          />
          <button
            type="submit"
            aria-label="Save idea"
            disabled={addingIdea || !ideaText.trim()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#6D4AE0] text-white disabled:opacity-40"
          >
            {addingIdea ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-5 w-5" />
            )}
          </button>
        </form>
        {formError && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {formError}
          </p>
        )}

        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Loading ideas...
          </p>
        ) : error ? (
          <p className="py-6 text-center text-sm text-danger">{error}</p>
        ) : activeIdeas.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No ideas yet. Write your first one above.
          </p>
        ) : (
          <div className="mt-4 columns-2 gap-3 lg:columns-3">
            {activeIdeas.map((idea, index) => (
              <article
                key={idea.id}
                className={cn(
                  "mb-3 break-inside-avoid rounded-[22px] p-3.5",
                  // Count from the oldest so a card keeps its colour.
                  IDEA_TINTS[(activeIdeas.length - index) % IDEA_TINTS.length]
                )}
              >
                <BidiText
                  as="p"
                  text={idea.text}
                  className="text-[14.5px] leading-snug font-semibold break-words"
                />
                <div className="mt-3 flex items-center justify-between gap-1">
                  <span className="text-[11.5px] text-muted-foreground">
                    {formatDisplayDate(idea.created_at.slice(0, 10))}
                  </span>
                  <span className="flex">
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm("Delete this idea? This cannot be undone.")) {
                          void deleteInboxItem(idea.id);
                        }
                      }}
                      aria-label="Delete idea"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-danger"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConvertingIdea(idea);
                        setConvertKind("Task");
                        setConvertDate(todayStr);
                      }}
                      aria-label="Turn into task or goal"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-card/80"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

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
