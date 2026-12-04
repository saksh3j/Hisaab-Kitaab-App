"use client";

import { useEffect, useMemo, useRef } from "react";
import { CalendarRange, Check, X } from "lucide-react";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";

export interface MonthFilterOption {
  key: string;
  label: string;
  count: number;
}

interface MonthFilterSheetProps {
  isOpen: boolean;
  title: string;
  selectedKey: string;
  totalCount: number;
  options: MonthFilterOption[];
  onSelect: (key: string) => void;
  onClose: () => void;
}

export function MonthFilterSheet({
  isOpen,
  title,
  selectedKey,
  totalCount,
  options,
  onSelect,
  onClose,
}: MonthFilterSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useBackHandler(isOpen, onClose);
  const transition = useModalTransition(isOpen, 220);
  const swipe = useSwipeToClose({
    isOpen,
    onClose,
    panelRef,
    overlayRef,
  });
  const { consumeDismissedBySwipe } = swipe;

  const initialOverlayStyle = useMemo<React.CSSProperties>(
    () => ({ opacity: 0 }),
    [],
  );
  const initialPanelStyle = useMemo<React.CSSProperties>(
    () => ({
      transform: "translate3d(0, 40px, 0)",
      opacity: 0,
      willChange: "transform, opacity",
      backfaceVisibility: "hidden",
    }),
    [],
  );

  useEffect(() => {
    if (!transition.isMounted) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [transition.isMounted]);

  useEffect(() => {
    if (!transition.isMounted) return;
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    if (!panel || !overlay) return;

    if (transition.isVisible) {
      overlay.style.transition = "opacity 180ms ease";
      overlay.style.opacity = "1";
      panel.style.transition =
        "transform 220ms cubic-bezier(0.22,1,0.36,1), opacity 180ms ease";
      panel.style.transform = "translate3d(0, 0, 0)";
      panel.style.opacity = "1";
      return;
    }

    if (consumeDismissedBySwipe()) return;

    overlay.style.transition = "opacity 160ms ease";
    overlay.style.opacity = "0";
    panel.style.transition =
      "transform 200ms cubic-bezier(0.22,1,0.36,1), opacity 160ms ease";
    panel.style.transform = "translate3d(0, 40px, 0)";
    panel.style.opacity = "0";
  }, [consumeDismissedBySwipe, transition.isMounted, transition.isVisible]);

  if (!transition.isMounted) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      onTouchCancel={(e) => e.stopPropagation()}
    >
      <div
        ref={overlayRef}
        className="absolute inset-0 bg-black/45 touch-none"
        style={initialOverlayStyle}
        onClick={() => {
          if (isOpen) onClose();
        }}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="surface-glass relative flex max-h-[78vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-border/70 shadow-2xl safe-bottom sm:max-w-sm sm:rounded-2xl"
        style={initialPanelStyle}
      >
        <div
          className="flex shrink-0 cursor-grab justify-center pt-3 pb-1 active:cursor-grabbing touch-none sm:hidden"
          {...swipe.dragHandlers}
        >
          <div className="h-1 w-10 rounded-full bg-border" />
        </div>

        <div
          className="flex shrink-0 items-center justify-between border-b border-border px-4 pt-4 pb-3 touch-none"
          {...swipe.dragHandlers}
        >
          <div className="flex items-center gap-2">
            <CalendarRange className="h-4 w-4 text-primary" />
            <div>
              <h2 className="text-base font-semibold">{title}</h2>
              <p className="text-xs text-muted-foreground">
                Kis month ki transaction dekhni hai?
              </p>
            </div>
          </div>
          <button
            type="button"
            onTouchStart={(e) => e.stopPropagation()}
            onClick={onClose}
            aria-label="Close month filter"
            className="rounded-lg p-1.5 hover:bg-muted"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <div className="app-scrollbar overscroll-contain flex-1 space-y-2 overflow-y-auto px-4 py-4">
          <button
            type="button"
            onClick={() => {
              onSelect("all");
              onClose();
            }}
            className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors ${
              selectedKey === "all"
                ? "border-primary/45 bg-primary/10"
                : "border-border bg-background hover:bg-muted/40"
            }`}
          >
            <div>
              <p className="text-sm font-medium">All Months</p>
              <p className="text-xs text-muted-foreground">
                {totalCount} transaction{totalCount === 1 ? "" : "s"}
              </p>
            </div>
            {selectedKey === "all" && (
              <Check className="h-4 w-4 text-primary" />
            )}
          </button>

          {options.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => {
                onSelect(option.key);
                onClose();
              }}
              className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors ${
                selectedKey === option.key
                  ? "border-primary/45 bg-primary/10"
                  : "border-border bg-background hover:bg-muted/40"
              }`}
            >
              <div>
                <p className="text-sm font-medium">{option.label}</p>
                <p className="text-xs text-muted-foreground">
                  {option.count} transaction{option.count === 1 ? "" : "s"}
                </p>
              </div>
              {selectedKey === option.key && (
                <Check className="h-4 w-4 text-primary" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
