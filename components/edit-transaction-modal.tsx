"use client";

import { useEffect, useRef, useState } from "react";
import { Pencil, X } from "lucide-react";
import { toast } from "sonner";
import {
  CATEGORIES,
  Transaction,
  TransactionEditUpdates,
  applyDateInputValue,
  formatMoneyInput,
  parseMoneyInput,
  sanitizeMoneyInput,
  toDateInputValue,
} from "@/lib/store";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";

interface EditTransactionModalProps {
  isOpen: boolean;
  transaction: Transaction | null;
  onClose: () => void;
  onSave: (
    transactionId: string,
    updates: TransactionEditUpdates,
  ) => boolean | void;
}

const DATE_INPUT_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(dateInput: string): boolean {
  if (!DATE_INPUT_REGEX.test(dateInput)) return false;
  const [year, month, day] = dateInput.split("-").map(Number);
  const candidate = new Date(year, month - 1, day);
  return (
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day
  );
}

export function EditTransactionModal({
  isOpen,
  transaction,
  onClose,
  onSave,
}: EditTransactionModalProps) {
  const lastTransactionRef = useRef<Transaction | null>(transaction);
  if (transaction !== null) {
    lastTransactionRef.current = transaction;
  }
  const activeTransaction = transaction ?? lastTransactionRef.current;

  const [description, setDescription] = useState("");
  const [amountStr, setAmountStr] = useState("");
  const [dateInput, setDateInput] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleClose = () => {
    if (isSaving) return;
    onClose();
  };

  useBackHandler(isOpen, handleClose);
  const transition = useModalTransition(isOpen, 220);
  const swipe = useSwipeToClose({
    isOpen,
    onClose: handleClose,
    resetDelay: 0,
  });

  useEffect(() => {
    if (isOpen && transaction) {
      setDescription(transaction.description);
      setAmountStr(formatMoneyInput(transaction.amount));
      setDateInput(toDateInputValue(transaction.date));
      setError("");
      setIsSaving(false);
    }
  }, [isOpen, transaction]);

  if (!transition.isMounted || !activeTransaction) return null;

  const isLena = activeTransaction.type === "lena";
  const category = activeTransaction.category
    ? CATEGORIES.find((item) => item.id === activeTransaction.category)
    : null;

  const overlayStyle: React.CSSProperties = {
    opacity: transition.isVisible ? swipe.overlayOpacity : 0,
    transition: swipe.isDragging ? "none" : "opacity 160ms ease",
  };

  const panelStyle: React.CSSProperties = {
    transform: `translate3d(0, ${swipe.dragOffset + (transition.isVisible ? 0 : 18)}px, 0)`,
    opacity: transition.isVisible ? 1 : 0.98,
    transition: swipe.isDragging
      ? "none"
      : "transform 220ms cubic-bezier(0.22,1,0.36,1), opacity 180ms ease",
    willChange: "transform, opacity",
    backfaceVisibility: "hidden",
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      const message = "Transaction name is required.";
      setError(message);
      toast.error(message);
      return;
    }

    const parsedAmount = parseMoneyInput(amountStr);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      const message = "Enter a valid amount greater than 0.";
      setError(message);
      toast.error(message);
      return;
    }

    if (!isValidCalendarDate(dateInput)) {
      const message = "Please select a valid date.";
      setError(message);
      toast.error(message);
      return;
    }

    setIsSaving(true);
    try {
      // Keep original timestamp untouched whenever the date input wasn't modified.
      const nextDate = applyDateInputValue(activeTransaction.date, dateInput);
      const saved = onSave(activeTransaction.id, {
        description: trimmedDescription,
        amount: parsedAmount,
        date: nextDate,
      });

      if (saved !== false) {
        onClose();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-black/50 transition-opacity"
        style={overlayStyle}
        onClick={handleClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-transaction-title"
        className="relative flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-popover shadow-2xl safe-bottom sm:rounded-2xl"
        style={panelStyle}
      >
        <div
          className="flex shrink-0 cursor-grab justify-center pt-3 pb-1 active:cursor-grabbing touch-none sm:hidden"
          {...swipe.dragHandlers}
        >
          <div className="h-1 w-10 rounded-full bg-border" />
        </div>

        <div
          className="flex shrink-0 items-center justify-between border-b border-border px-4 pt-3 pb-3 sm:pt-4"
          {...swipe.dragHandlers}
        >
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <Pencil className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="edit-transaction-title"
                className="text-base font-semibold leading-tight"
              >
                Edit Transaction
              </h2>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span
                  className={`text-[11px] font-semibold ${
                    isLena ? "text-success" : "text-danger"
                  }`}
                >
                  {isLena ? "Lena (+)" : "Dena (-)"}
                </span>
                {category && (
                  <span className="text-[11px] text-muted-foreground">
                    · {category.icon} {category.label}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            aria-label="Close edit transaction"
            className="rounded-lg p-1.5 hover:bg-muted disabled:opacity-50"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="app-scrollbar flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {error && (
              <div className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="edit-transaction-name"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Transaction Name
              </label>
              <input
                id="edit-transaction-name"
                type="text"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setError("");
                }}
                placeholder="Enter transaction name"
                className="w-full rounded-xl border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                autoFocus
              />
            </div>

            <div>
              <label
                htmlFor="edit-transaction-amount"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Amount
              </label>
              <div className="relative">
                <span className="absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-muted-foreground">
                  ₹
                </span>
                <input
                  id="edit-transaction-amount"
                  type="text"
                  inputMode="decimal"
                  value={amountStr}
                  onChange={(e) => {
                    setAmountStr(sanitizeMoneyInput(e.target.value));
                    setError("");
                  }}
                  onWheel={(e) => e.currentTarget.blur()}
                  placeholder="0.00"
                  className="w-full rounded-xl border border-border bg-input py-2.5 pr-3 pl-7 font-mono text-base font-bold text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-transaction-date"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                Date
              </label>
              <input
                id="edit-transaction-date"
                type="date"
                value={dateInput}
                onChange={(e) => {
                  setDateInput(e.target.value);
                  setError("");
                }}
                className="w-full rounded-xl border border-border bg-input px-3 py-2.5 text-sm text-foreground [color-scheme:light] focus:outline-none focus:ring-1 focus:ring-ring dark:[color-scheme:dark]"
              />
            </div>
          </div>

          <div className="flex shrink-0 gap-2.5 border-t border-border px-4 pt-3 pb-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSaving}
              className="flex-1 rounded-xl bg-muted py-2.5 text-sm font-medium text-foreground transition-opacity active:opacity-80 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition-opacity active:opacity-80 disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
