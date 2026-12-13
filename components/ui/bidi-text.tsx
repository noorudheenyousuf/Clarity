import * as React from "react";
import { detectTextDirection } from "@/lib/domain/bidi";
import { cn } from "@/lib/utils/cn";

export interface BidiTextProps extends React.HTMLAttributes<HTMLSpanElement> {
  text: string;
  as?: "span" | "p" | "div" | "h1" | "h2" | "h3";
}

/**
 * Renders user-authored text with automatic RTL/LTR detection (Arabic, Malayalam, Latin).
 */
export function BidiText({
  text,
  as: Component = "span",
  className,
  ...props
}: BidiTextProps) {
  const dir = detectTextDirection(text);
  return (
    <Component dir={dir} className={cn("bidi-text", className)} {...props}>
      {text}
    </Component>
  );
}
