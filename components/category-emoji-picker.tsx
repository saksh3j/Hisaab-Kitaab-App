"use client";

export const CATEGORY_EMOJIS = [
  "🏷️",
  "🍔",
  "☕",
  "🚕",
  "🚆",
  "✈️",
  "🛍️",
  "🏠",
  "💡",
  "📱",
  "💊",
  "⛽",
  "🎬",
  "🎮",
  "📚",
  "🏋️",
  "🎁",
  "💼",
] as const;

interface CategoryEmojiPickerProps {
  value: string;
  onChange: (emoji: string) => void;
}

export function CategoryEmojiPicker({
  value,
  onChange,
}: CategoryEmojiPickerProps) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Category emoji">
      {CATEGORY_EMOJIS.map((emoji) => {
        const selected = value === emoji;
        return (
          <button
            key={emoji}
            type="button"
            onClick={() => onChange(emoji)}
            aria-label={`Select ${emoji} emoji`}
            aria-checked={selected}
            role="radio"
            className={`flex h-8 w-8 items-center justify-center rounded-lg border text-base transition-all active:scale-95 ${
              selected
                ? "border-primary bg-primary/15 ring-1 ring-primary/40"
                : "border-border/70 bg-background/80 hover:bg-muted"
            }`}
          >
            {emoji}
          </button>
        );
      })}
    </div>
  );
}
