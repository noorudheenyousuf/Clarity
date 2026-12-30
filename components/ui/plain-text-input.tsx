"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";

interface PlainTextInputProps {
  value: string;
  onChange: (value: string) => void;
  "aria-label": string;
  id?: string;
  placeholder?: string;
  multiline?: boolean;
  autoFocus?: boolean;
  maxLength?: number;
  /** Enter on a single-line field. Defaults to submitting the surrounding form. */
  onEnter?: () => void;
  className?: string;
}

/**
 * Text field built on contenteditable instead of <input>/<textarea>.
 * Mobile browsers and password managers do not treat it as a form field, so the
 * autofill bar above the keyboard never covers Save / Cancel.
 */
export const PlainTextInput = React.forwardRef<
  HTMLDivElement,
  PlainTextInputProps
>(function PlainTextInput(
  {
    value,
    onChange,
    placeholder,
    multiline = false,
    autoFocus = false,
    maxLength,
    onEnter,
    className,
    ...props
  },
  forwardedRef
) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(forwardedRef, () => ref.current!, []);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    try {
      el.contentEditable = "plaintext-only";
    } catch {
      el.contentEditable = "true";
    }
    if (autoFocus) el.focus();
  }, [autoFocus]);

  // Only write to the DOM when it differs, so the caret does not jump.
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.textContent !== value) el.textContent = value;
  }, [value]);

  function handleInput() {
    const el = ref.current;
    if (!el) return;
    let next = multiline ? el.innerText : (el.textContent ?? "");
    if (!multiline) next = next.replace(/[\r\n]+/g, " ");
    if (next.trim() === "" && next.length <= 1) next = "";
    if (maxLength && next.length > maxLength) {
      next = next.slice(0, maxLength);
      el.textContent = next;
      window.getSelection()?.selectAllChildren(el);
      window.getSelection()?.collapseToEnd();
    }
    if (next === "") el.textContent = "";
    onChange(next);
  }

  return (
    <div
      {...props}
      ref={ref}
      role="textbox"
      aria-multiline={multiline}
      tabIndex={0}
      dir="auto"
      spellCheck={false}
      autoCapitalize="off"
      enterKeyHint={multiline ? "enter" : "done"}
      data-placeholder={placeholder}
      suppressContentEditableWarning
      onInput={handleInput}
      onKeyDown={(e) => {
        if (multiline || e.key !== "Enter" || e.nativeEvent.isComposing) return;
        e.preventDefault();
        if (onEnter) onEnter();
        else e.currentTarget.closest("form")?.requestSubmit();
      }}
      className={cn(
        "plain-input min-w-0 cursor-text break-words text-foreground outline-none",
        multiline ? "whitespace-pre-wrap" : "overflow-hidden whitespace-pre",
        className
      )}
    />
  );
});
