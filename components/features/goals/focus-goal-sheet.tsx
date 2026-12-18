"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import {
  CARD_COLORS,
  type CardColorKey,
} from "@/lib/domain/card-colors";
import { sortMilestones } from "@/lib/domain/goals";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { BottomSheetDialog } from "@/components/ui/bottom-sheet-dialog";
import { Button } from "@/components/ui/button";
import type { Goal } from "@/types";

interface DraftMilestone {
  key: string;
  existingId?: string;
  title: string;
  completed: boolean;
}

interface FocusGoalSheetProps {
  open: boolean;
  onClose: () => void;
  goal?: Goal | null;
}

/**
 * Tall bottom-to-top goal editor matching focus-goals-sheet.html:
 * Goal title, Topics (add/edit/reorder/delete with bullet points),
 * evenly-justified 5 Card Colours, and Save changes.
 */
export function FocusGoalSheet({ open, onClose, goal }: FocusGoalSheetProps) {
  const {
    milestones,
    cardColors,
    setCardColor,
    createGoal,
    updateGoal,
    deleteGoal,
    createMilestone,
    updateMilestone,
    deleteMilestone,
  } = useClarity();

  const isEditing = Boolean(goal);
  const [title, setTitle] = React.useState("");
  const [drafts, setDrafts] = React.useState<DraftMilestone[]>([]);
  const [removedIds, setRemovedIds] = React.useState<string[]>([]);
  const [newMilestoneText, setNewMilestoneText] = React.useState("");
  const [color, setColor] = React.useState<CardColorKey>("blue");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    setNewMilestoneText("");
    setRemovedIds([]);

    if (goal) {
      setTitle(goal.title);
      setColor(cardColors[goal.id] ?? "blue");
      const existing = sortMilestones(
        milestones.filter((m) => !m.deleted_at && m.goal_id === goal.id)
      );
      setDrafts(
        existing.map((m) => ({
          key: m.id,
          existingId: m.id,
          title: m.title,
          completed: m.completed,
        }))
      );
    } else {
      setTitle("");
      setColor("blue");
      setDrafts([]);
    }
  }, [open, goal, milestones, cardColors]);

  function addDraftMilestone() {
    const trimmed = newMilestoneText.trim();
    if (!trimmed) return;
    setDrafts((prev) => [
      ...prev,
      {
        key: `new-${Date.now()}-${Math.random()}`,
        title: trimmed,
        completed: false,
      },
    ]);
    setNewMilestoneText("");
  }

  function moveDraft(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= drafts.length) return;
    setDrafts((prev) => {
      const next = [...prev];
      const temp = next[index]!;
      next[index] = next[target]!;
      next[target] = temp;
      return next;
    });
  }

  function removeDraft(index: number) {
    const item = drafts[index];
    if (item?.existingId) {
      setRemovedIds((prev) => [...prev, item.existingId!]);
    }
    setDrafts((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Goal title is required.");
      return;
    }

    setSubmitting(true);
    try {
      let targetGoalId = goal?.id;

      if (goal) {
        await updateGoal(goal.id, { title: trimmedTitle });
      } else {
        const created = await createGoal({
          title: trimmedTitle,
          priority: "medium",
          status: "active",
        });
        targetGoalId = created.id;
      }

      if (targetGoalId) {
        setCardColor(targetGoalId, color);

        for (const id of removedIds) {
          await deleteMilestone(id);
        }

        const cleanDrafts = drafts.filter((d) => d.title.trim().length > 0);
        for (let i = 0; i < cleanDrafts.length; i++) {
          const item = cleanDrafts[i]!;
          if (item.existingId) {
            await updateMilestone(item.existingId, {
              title: item.title.trim(),
              completed: item.completed,
              order: i,
            });
          } else {
            await createMilestone({
              goal_id: targetGoalId,
              title: item.title.trim(),
            });
          }
        }
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save goal.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteGoal() {
    if (!goal) return;
    setSubmitting(true);
    try {
      await deleteGoal(goal.id);
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <BottomSheetDialog
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit goal" : "New goal"}
      titleId="focus-goal-sheet-title"
      closeLabel="Close goal editor"
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSave} autoComplete="off" className="space-y-6" noValidate>
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger"
          >
            {error}
          </p>
        )}

        {/* 1. Goal Title */}
        <div>
          <label
            htmlFor="focus-goal-title"
            className="mb-2 block text-[13px] font-medium text-muted-foreground"
          >
            Goal title
          </label>
          <input
            id="focus-goal-title"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Memorise Juz Amma"
            maxLength={120}
            dir="auto"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            data-lpignore="true"
            data-1p-ignore="true"
            data-bwignore="true"
            data-form-type="other"
            className="w-full rounded-2xl border-[1.5px] border-border bg-card px-3.5 py-3 text-lg font-semibold text-foreground outline-none focus:border-primary"
          />
        </div>

        {/* 2. Topics */}
        <div>
          <label
            htmlFor="focus-milestone-input"
            className="mb-2 block text-[13px] font-medium text-muted-foreground"
          >
            Topics
          </label>

          <div className="flex items-center gap-2 border-b-2 border-border pb-1 focus-within:border-primary">
            <input
              id="focus-milestone-input"
              value={newMilestoneText}
              onChange={(e) => setNewMilestoneText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addDraftMilestone();
                }
              }}
              placeholder="Add a topic…"
              dir="auto"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              maxLength={120}
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-base text-foreground outline-none"
            />
            <button
              type="button"
              onClick={addDraftMilestone}
              aria-label="Add topic"
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white transition-opacity",
                newMilestoneText.trim() ? "opacity-100" : "opacity-35"
              )}
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-2">
            {drafts.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No topics yet
              </p>
            ) : (
              drafts.map((item, idx) => (
                <div
                  key={item.key}
                  className="flex items-center gap-2 border-b border-border/60 py-2 last:border-b-0"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "ml-1 h-2.5 w-2.5 shrink-0 rounded-full",
                      item.completed ? "bg-[#2E9E6B]" : "bg-primary"
                    )}
                  />

                  <input
                    value={item.title}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((d, i) =>
                          i === idx ? { ...d, title: e.target.value } : d
                        )
                      )
                    }
                    dir="auto"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-bwignore="true"
                    data-form-type="other"
                    aria-label="Topic title"
                    className="min-w-0 flex-1 rounded-lg bg-transparent px-1.5 py-1.5 text-[15px] text-foreground outline-none focus:bg-subtle"
                  />

                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveDraft(idx, -1)}
                    aria-label="Move up"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface disabled:opacity-25"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === drafts.length - 1}
                    onClick={() => moveDraft(idx, 1)}
                    aria-label="Move down"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface disabled:opacity-25"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeDraft(idx)}
                    aria-label="Delete topic"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-danger hover:bg-danger/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 3. Card Colour — evenly justified across the full width */}
        <div>
          <span className="mb-2.5 block text-[13px] font-medium text-muted-foreground">
            Card colour
          </span>
          <div
            role="radiogroup"
            aria-label="Card colour"
            className="flex w-full items-center justify-between gap-2"
          >
            {CARD_COLORS.map((c) => {
              const selected = color === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={c.name}
                  onClick={() => setColor(c.key)}
                  style={{
                    backgroundColor: c.hex,
                    boxShadow: selected
                      ? `0 0 0 3px var(--bg-card), 0 0 0 5px ${c.hex}`
                      : "0 2px 6px rgba(15,23,42,0.22)",
                  }}
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-full text-white transition-transform",
                    selected && "scale-105"
                  )}
                >
                  <Check
                    className={cn(
                      "h-5 w-5 transition-opacity",
                      selected ? "opacity-100" : "opacity-0"
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Save changes */}
        <div className="flex items-center gap-2.5 border-t border-border pt-4">
          {isEditing && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={submitting}
              onClick={() => void handleDeleteGoal()}
              aria-label="Delete goal"
              className="h-12 w-12 shrink-0 rounded-full border-danger/30 text-danger hover:bg-danger/10"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
          <Button
            type="submit"
            disabled={submitting}
            className="h-[52px] flex-1 rounded-full bg-accent text-base font-semibold text-white shadow-[0_4px_10px_rgba(37,73,127,0.4)] hover:opacity-95"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Save changes
          </Button>
        </div>
      </form>
    </BottomSheetDialog>
  );
}
