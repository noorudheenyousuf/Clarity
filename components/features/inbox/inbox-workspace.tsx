"use client";

import * as React from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowRightCircle,
  Check,
  Inbox as InboxIcon,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { inboxItemCreateSchema } from "@/lib/domain/schemas";
import { cn } from "@/lib/utils/cn";
import { useClarity } from "@/components/features/clarity-provider";
import { ConvertInboxDialog } from "@/components/features/inbox/convert-inbox-dialog";
import { Badge } from "@/components/ui/badge";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { InboxItem } from "@/types";

export function InboxWorkspace() {
  const {
    loading,
    error,
    inboxItems,
    createInboxItem,
    updateInboxItem,
    toggleArchiveInboxItem,
    deleteInboxItem,
  } = useClarity();

  const [tab, setTab] = React.useState<"active" | "archived">("active");
  const [text, setText] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editingText, setEditingText] = React.useState("");
  const [convertingItem, setConvertingItem] = React.useState<InboxItem | null>(
    null
  );

  const activeItems = React.useMemo(
    () =>
      inboxItems.filter((i) => !i.deleted_at && !i.archived),
    [inboxItems]
  );

  const archivedItems = React.useMemo(
    () =>
      inboxItems.filter((i) => !i.deleted_at && i.archived),
    [inboxItems]
  );

  const visibleItems = tab === "active" ? activeItems : archivedItems;

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const parsed = inboxItemCreateSchema.safeParse({ text, type: "note" });
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Please enter a thought or note."
      );
      return;
    }

    setSubmitting(true);
    try {
      await createInboxItem(parsed.data);
      setText("");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save inbox item."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(itemId: string) {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    await updateInboxItem(itemId, trimmed);
    setEditingId(null);
    setEditingText("");
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Inbox</h1>
        <p className="text-sm text-muted-foreground">
          Capture raw thoughts fast, then convert them into Tasks, Goals, or
          Milestones.
        </p>
      </div>

      {/* Add to Inbox */}
      <form onSubmit={handleAdd} className="space-y-2" noValidate>
        <div className="flex gap-2">
          <Input
            placeholder="Dump a thought, idea, or reminder..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="New inbox item"
          />
          <Button type="submit" disabled={submitting}>
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Capture
          </Button>
        </div>
        {formError && <p className="text-xs text-danger">{formError}</p>}
      </form>

      {/* Active / Archived Tabs */}
      <div role="tablist" aria-label="Inbox filter" className="flex gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "active"}
          onClick={() => setTab("active")}
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors",
            tab === "active"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:bg-surface"
          )}
        >
          <span>Active</span>
          <span className="rounded-full bg-primary-foreground/20 px-1.5 py-0.5 text-xs">
            {activeItems.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "archived"}
          onClick={() => setTab("archived")}
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors",
            tab === "archived"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:bg-surface"
          )}
        >
          <span>Archived</span>
          <span className="rounded-full bg-subtle px-1.5 py-0.5 text-xs text-muted-foreground">
            {archivedItems.length}
          </span>
        </button>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Loading inbox...
          </CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-danger">
            {error}
          </CardContent>
        </Card>
      ) : visibleItems.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center">
            <InboxIcon className="mx-auto mb-2 h-6 w-6 text-primary" />
            <p className="text-sm font-medium">
              {tab === "active" ? "Your inbox is clear" : "No archived items"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {tab === "active"
                ? "Use the input above or the floating + button to capture anything."
                : "Converted and archived items appear here."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {visibleItems.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <Card key={item.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    {isEditing ? (
                      <div className="flex gap-2">
                        <Input
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          aria-label="Edit inbox item"
                        />
                        <Button
                          size="icon"
                          aria-label="Save edit"
                          onClick={() => void handleSaveEdit(item.id)}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          aria-label="Cancel edit"
                          onClick={() => setEditingId(null)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <BidiText
                        as="p"
                        text={item.text}
                        className="text-sm font-medium"
                      />
                    )}

                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.converted_to && (
                        <Badge variant="success" className="text-[11px]">
                          Converted to {item.converted_to.replace("_", " ")}
                        </Badge>
                      )}
                      <span className="text-[11px] text-muted-foreground">
                        {item.created_at.slice(0, 10)}
                      </span>
                    </div>
                  </div>

                  {!isEditing && (
                    <div className="flex flex-wrap items-center gap-1">
                      {!item.archived && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setConvertingItem(item)}
                        >
                          <ArrowRightCircle className="h-3.5 w-3.5" />
                          Convert
                        </Button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditingText(item.text);
                        }}
                        aria-label="Edit inbox item"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void toggleArchiveInboxItem(item.id, !item.archived)
                        }
                        aria-label={
                          item.archived ? "Unarchive item" : "Archive item"
                        }
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-surface hover:text-foreground"
                      >
                        {item.archived ? (
                          <ArchiveRestore className="h-4 w-4" />
                        ) : (
                          <Archive className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteInboxItem(item.id)}
                        aria-label="Delete inbox item"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConvertInboxDialog
        item={convertingItem}
        onClose={() => setConvertingItem(null)}
      />
    </div>
  );
}
