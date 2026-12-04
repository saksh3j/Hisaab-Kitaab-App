"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, IndianRupee, X } from "lucide-react";
import { parseMoneyInput, sanitizeMoneyInput } from "@/lib/store";
import { isValidAmountRange, isValidDateRange } from "@/lib/history";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";

interface HistoryRangeFilterSheetProps {
  isOpen: boolean;
  mode: "date" | "amount" | null;
  fromDate: string;
  toDate: string;
  minAmountStr: string;
  maxAmountStr: string;
  onApplyDate: (fromDate: string, toDate: string) => void;
  onApplyAmount: (minAmountStr: string, maxAmountStr: string) => void;
  onClose: () => void;
}

export function HistoryRangeFilterSheet({
  isOpen,
  mode,
  fromDate,
  toDate,
  minAmountStr,
  maxAmountStr,
  onApplyDate,
  onApplyAmount,
  onClose,
}: HistoryRangeFilterSheetProps) {
  const lastModeRef = useRef<"date" | "amount">(mode ?? "date");
  if (mode !== null) {
    lastModeRef.current = mode;
  }
  const activeMode = mode ?? lastModeRef.current;

  const [draftFromDate, setDraftFromDate] = useState(fromDate);
  const [draftToDate, setDraftToDate] = useState(toDate);
  const [draftMinStr, setDraftMinStr] = useState(minAmountStr);
  const [draftMaxStr, setDraftMaxStr] = useState(maxAmountStr);

  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const fromDateInputRef = useRef<HTMLInputElement>(null);
  const minAmountInputRef = useRef<HTMLInputElement>(null);

  useBackHandler(isOpen, onClose);
  const transition = useModalTransition(isOpen, 220);
  const swipe = useSwipeToClose({
    isOpen,
    onClose,
    panelRef,
    overlayRef,
  });
  const { consumeDismissedBySwipe } = swipe;

  useEffect(() => {
    if (!isOpen) return;
    setDraftFromDate(fromDate);
    setDraftToDate(toDate);
    setDraftMinStr(minAmountStr);
    setDraftMaxStr(maxAmountStr);

    const focusTimer = window.setTimeout(() => {
      if (activeMode === "amount") {
        minAmountInputRef.current?.focus({ preventScroll: true });
      } else {
        fromDateInputRef.current?.focus({ preventScroll: true });
      }
    }, 240);

    return () => window.clearTimeout(focusTimer);
  }, [activeMode, fromDate, isOpen, maxAmountStr, minAmountStr, toDate]);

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

  const isDateMode = activeMode === "date";
  const parsedMin = draftMinStr.trim() ? parseMoneyInput(draftMinStr) : null;
  const parsedMax = draftMaxStr.trim() ? parseMoneyInput(draftMaxStr) : null;
  const dateValid = isValidDateRange(draftFromDate, draftToDate);
  const amountValid = isValidAmountRange(parsedMin, parsedMax);
  const isFormValid = isDateMode ? dateValid : amountValid;

  const canClear = isDateMode
    ? Boolean(fromDate || toDate || draftFromDate || draftToDate)
    : Boolean(
        minAmountStr.trim() ||
          maxAmountStr.trim() ||
          draftMinStr.trim() ||
          draftMaxStr.trim(),
      );

  const handleClear = () => {
    if (isDateMode) {
      setDraftFromDate("");
      setDraftToDate("");
      onApplyDate("", "");
    } else {
      setDraftMinStr("");
      setDraftMaxStr("");
      onApplyAmount("", "");
    }
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    if (isDateMode) {
      onApplyDate(draftFromDate, draftToDate);
    } else {
      onApplyAmount(draftMinStr.trim(), draftMaxStr.trim());
    }
    onClose();
  };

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
        aria-label={isDateMode ? "Date Range Filter" : "Amount Range Filter"}
        className="surface-glass relative flex max-h-[82vh] max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-border/70 shadow-2xl safe-bottom sm:max-w-sm sm:rounded-2xl"
        style={initialPanelStyle}
      >
        <div
          className="flex shrink-0 cursor-grab justify-center pt-3 pb-1 active:cursor-grabbing touch-none sm:hidden"
          {...swipe.dragHandlers}
        >
          <div className="h-1 w-10 rounded-full bg-border" />
        </div>

        <div
          className="flex shrink-0 items-center justify-between border-b border-border px-4 pt-3.5 pb-3 touch-none"
          {...swipe.dragHandlers}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/60 ${
                isDateMode ? "text-amber" : "text-cyan"
              }`}
            >
              {isDateMode ? (
                <CalendarDays className="h-4 w-4" />
              ) : (
                <IndianRupee className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-foreground">
                {isDateMode ? "Date Filter" : "Amount Filter"}
              </h2>
              <p className="truncate text-xs text-muted-foreground">
                {isDateMode
                  ? "Filter transactions by optional date range"
                  : "Filter transactions by optional ₹ range"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onTouchStart={(e) => e.stopPropagation()}
            onClick={onClose}
            aria-label={isDateMode ? "Close date filter" : "Close amount filter"}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="app-scrollbar overscroll-contain flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {isDateMode ? (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber">
                  <CalendarDays className="h-3.5 w-3.5" />
                  <span>Date Range</span>
                </div>
                <div>
                  <label
                    htmlFor="history-from-date"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    From Date
                  </label>
                  <input
                    ref={fromDateInputRef}
                    id="history-from-date"
                    type="date"
                    value={draftFromDate}
                    max={draftToDate || undefined}
                    onChange={(e) => setDraftFromDate(e.target.value)}
                    className="w-full rounded-xl border border-border bg-input px-3 py-2.5 text-xs font-medium text-foreground transition-colors focus:border-amber/60 focus:outline-none focus:ring-2 focus:ring-amber/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="history-to-date"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    To Date
                  </label>
                  <input
                    id="history-to-date"
                    type="date"
                    value={draftToDate}
                    min={draftFromDate || undefined}
                    onChange={(e) => setDraftToDate(e.target.value)}
                    className="w-full rounded-xl border border-border bg-input px-3 py-2.5 text-xs font-medium text-foreground transition-colors focus:border-amber/60 focus:outline-none focus:ring-2 focus:ring-amber/20"
                  />
                </div>

                {!dateValid && (
                  <p className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs font-medium text-danger">
                    From Date cannot be later than To Date.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan">
                  <IndianRupee className="h-3.5 w-3.5" />
                  <span>Amount Range</span>
                </div>
                <div>
                  <label
                    htmlFor="history-min-amount"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Minimum Amount (₹)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-mono font-semibold text-cyan">
                      ₹
                    </span>
                    <input
                      ref={minAmountInputRef}
                      id="history-min-amount"
                      type="text"
                      inputMode="decimal"
                      value={draftMinStr}
                      onChange={(e) =>
                        setDraftMinStr(sanitizeMoneyInput(e.target.value))
                      }
                      placeholder="0"
                      className="w-full rounded-xl border border-border bg-input py-2.5 pr-3 pl-7 text-xs font-mono font-medium text-foreground placeholder:text-muted-foreground transition-colors focus:border-cyan/60 focus:outline-none focus:ring-2 focus:ring-cyan/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="history-max-amount"
                    className="mb-1.5 block text-xs font-medium text-muted-foreground"
                  >
                    Maximum Amount (₹)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-mono font-semibold text-cyan">
                      ₹
                    </span>
                    <input
                      id="history-max-amount"
                      type="text"
                      inputMode="decimal"
                      value={draftMaxStr}
                      onChange={(e) =>
                        setDraftMaxStr(sanitizeMoneyInput(e.target.value))
                      }
                      placeholder="Any"
                      className="w-full rounded-xl border border-border bg-input py-2.5 pr-3 pl-7 text-xs font-mono font-medium text-foreground placeholder:text-muted-foreground transition-colors focus:border-cyan/60 focus:outline-none focus:ring-2 focus:ring-cyan/20"
                    />
                  </div>
                </div>

                {!amountValid && (
                  <p className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs font-medium text-danger">
                    Minimum amount cannot be greater than maximum amount.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2.5 border-t border-border px-4 py-3">
            <button
              type="button"
              disabled={!canClear}
              onClick={handleClear}
              className="rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-40"
            >
              {isDateMode ? "Clear Date Filter" : "Clear Amount Filter"}
            </button>
            <button
              type="submit"
              disabled={!isFormValid}
              className="flex-1 rounded-xl bg-primary py-2.5 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-40"
            >
              {isDateMode ? "Apply Date Filter" : "Apply Amount Filter"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
