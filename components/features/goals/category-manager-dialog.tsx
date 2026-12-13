"use client";

import * as React from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { categoryCreateSchema } from "@/lib/domain/schemas";
import { useClarity } from "@/components/features/clarity-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface CategoryManagerDialogProps {
  open: boolean;
  onClose: () => void;
}

const COLOR_PRESETS = [
  "#174F85",
  "#2878C8",
  "#0D9488",
  "#6D28D9",
  "#B45309",
  "#047857",
  "#1D4ED8",
  "#BE185D",
] as const;

export function CategoryManagerDialog({
  open,
  onClose,
}: CategoryManagerDialogProps) {
  const { categories, createCategory, deleteCategory } = useClarity();
  const [name, setName] = React.useState("");
  const [color, setColor] = React.useState<string>(COLOR_PRESETS[0]);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  if (!open) return null;

  async function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsed = categoryCreateSchema.safeParse({ name, color });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid category.");
      return;
    }

    setSubmitting(true);
    try {
      await createCategory(parsed.data);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add category.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-manager-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/25 p-4 sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="category-manager-title" className="text-lg font-semibold">
            Manage Categories
          </h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close category manager"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <form onSubmit={handleAdd} className="mb-4 space-y-3" noValidate>
          {error && (
            <p className="rounded-xl border border-danger/30 bg-danger/10 p-2.5 text-xs text-danger">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <Input
              placeholder="New category name..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label="New category name"
            />
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Add
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Color:</span>
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                aria-label={`Select color ${preset}`}
                onClick={() => setColor(preset)}
                className="flex h-8 w-8 items-center justify-center rounded-full border-2"
                style={{
                  backgroundColor: preset,
                  borderColor: color === preset ? "var(--text-primary)" : "transparent",
                }}
              />
            ))}
          </div>
        </form>

        <ul className="space-y-2">
          {categories.map((cat) => (
            <li
              key={cat.id}
              className="flex items-center justify-between rounded-xl border border-border bg-subtle px-3 py-2"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="text-sm font-medium">{cat.name}</span>
                {cat.is_default && (
                  <Badge variant="outline" className="text-[10px]">
                    Default
                  </Badge>
                )}
              </div>

              {!cat.is_default && (
                <button
                  type="button"
                  onClick={() => void deleteCategory(cat.id)}
                  aria-label={`Delete category ${cat.name}`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-muted-foreground hover:bg-danger/10 hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
