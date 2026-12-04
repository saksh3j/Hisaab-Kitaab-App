"use client";

import type { KeyboardEvent } from "react";

interface CategoryEmojiInputProps {
  value: string;
  onChange: (emoji: string) => void;
  onSubmitEnter?: () => void;
  compact?: boolean;
}

/**
 * Simple uncontrolled-character-limit text input that lets users enter or paste
 * any single or multi-code-point emoji directly from their device keyboard.
 */
export function CategoryEmojiInput({
  value,
  onChange,
  onSubmitEnter,
  compact = false,
}: CategoryEmojiInputProps) {
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && onSubmitEnter) {
      e.preventDefault();
      onSubmitEnter();
    }
  };

  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onSubmitEnter ? handleKeyDown : undefined}
      placeholder="😀 Add emoji (optional)"
      aria-label="Category emoji (optional)"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      className={`w-full border border-border bg-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring ${
        compact
          ? "rounded-lg px-2.5 py-1.5 text-xs"
          : "rounded-xl px-3 py-2 text-xs"
      }`}
    />
  );
}
