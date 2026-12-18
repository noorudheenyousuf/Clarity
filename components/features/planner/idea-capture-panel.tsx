"use client";

import * as React from "react";
import { ArrowRightCircle, Lightbulb, Loader2, Plus } from "lucide-react";
import { inboxItemCreateSchema } from "@/lib/domain/schemas";
import { useClarity } from "@/components/features/clarity-provider";
import { ConvertInboxDialog } from "@/components/features/inbox/convert-inbox-dialog";
import { BidiText } from "@/components/ui/bidi-text";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { InboxItem } from "@/types";

export function IdeaCapturePanel() {
  const { inboxItems, createInboxItem } = useClarity();
  const [text, setText] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [convertingItem, setConvertingItem] = React.useState<InboxItem | null>(
    null
  );

  const ideas = React.useMemo(
    () =>
      inboxItems.filter(
        (item) => !item.deleted_at && !item.archived && !item.converted_to
      ),
    [inboxItems]
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = inboxItemCreateSchema.safeParse({ text, type: "note" });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter an idea first.");
      return;
    }

    setSubmitting(true);
    try {
      await createInboxItem(parsed.data);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save idea.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-primary" />
            Ideas
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Capture an idea now; turn it into a task or goal when you are ready.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={handleSubmit} className="flex gap-2" noValidate>
            <Input
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Write an idea..."
              aria-label="New idea"
            />
            <Button
              type="submit"
              size="icon"
              disabled={submitting}
              aria-label="Save idea"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-5 w-5" />
              )}
            </Button>
          </form>

          {error && (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          )}

          {ideas.length === 0 ? (
            <p className="py-1 text-xs text-muted-foreground">
              Your ideas will appear here.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {ideas.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                >
                  <BidiText
                    as="p"
                    text={item.text}
                    className="min-w-0 flex-1 break-words text-sm"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setConvertingItem(item)}
                  >
                    <ArrowRightCircle className="h-3.5 w-3.5" />
                    Convert
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ConvertInboxDialog
        item={convertingItem}
        onClose={() => setConvertingItem(null)}
      />
    </>
  );
}
