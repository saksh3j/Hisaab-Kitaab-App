"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  X,
  Check,
  Search,
  Minus,
  Plus,
  Wallet,
  ShoppingBag,
  Pencil,
  ArrowRightLeft,
} from "lucide-react";
import { AvatarData } from "@/lib/avatar";
import { Avatar } from "@/components/avatar";
import { CategoryEmojiInput } from "@/components/category-emoji-input";
import {
  Member,
  CategoryItem,
  Transaction,
  TransactionCategory,
  TransactionEditUpdates,
  TransactionSplit,
  CATEGORIES,
  applyDateInputValue,
  formatCurrency,
  formatMoneyInput,
  parseMoneyInput,
  roundMoney,
  sanitizeMoneyInput,
  toDateInputValue,
  toMinorUnits,
} from "@/lib/store";
import {
  buildEqualSplitPlan,
  calculateSplitAllocation,
} from "@/lib/transaction-splits";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";

interface AddTransactionModalProps {
  isOpen: boolean;
  members: Member[];
  categories?: CategoryItem[];
  currentUserName?: string;
  currentUserAvatar?: AvatarData;
  mode: "payment" | "expense" | null;
  onClose: () => void;
  onAdd?: (
    type: "lena" | "dena",
    amount: number,
    description: string,
    splits: TransactionSplit[],
    category?: TransactionCategory,
  ) => void;
  onAddCategory?: (label: string, icon?: string) => CategoryItem | null;
  editTransaction?: Transaction | null;
  editMemberId?: string;
  transactionActionMode?: "edit" | "move";
  onEditSave?: (
    transactionId: string,
    updates: TransactionEditUpdates,
  ) => boolean | void;
  onMoveConfirm?: (
    sourceMemberId: string,
    destinationMemberId: string,
    transactionId: string,
    updates: TransactionEditUpdates,
  ) => boolean | void;
}

type SplitMode = "equal" | "custom";
const SELF_SPLIT_ID = "__self__";
const STEP = 50;
const MIN_AMOUNT = 1;
const DATE_INPUT_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateInput(value: string): boolean {
  if (!DATE_INPUT_REGEX.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const candidate = new Date(year, month - 1, day);
  return (
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day
  );
}

export function AddTransactionModal({
  isOpen,
  members,
  categories,
  currentUserName,
  currentUserAvatar,
  mode,
  onClose,
  onAdd,
  onAddCategory,
  editTransaction = null,
  editMemberId,
  transactionActionMode = "edit",
  onEditSave,
  onMoveConfirm,
}: AddTransactionModalProps) {
  const availableCategories = categories ?? CATEGORIES;
  const lastModeRef = useRef<"payment" | "expense">(mode ?? "payment");
  if (mode !== null) {
    lastModeRef.current = mode;
  }
  const displayMode = mode ?? lastModeRef.current;

  const lastEditTransactionRef = useRef<Transaction | null>(editTransaction);
  if (isOpen && editTransaction) {
    lastEditTransactionRef.current = editTransaction;
  }
  const activeEditTransaction =
    editTransaction ?? (!isOpen ? lastEditTransactionRef.current : null);
  const isEditMode = Boolean(activeEditTransaction);
  const isMoveMode = isEditMode && transactionActionMode === "move";

  const [subType, setSubType] = useState<"received" | "gave">("gave");
  const [amount, setAmount] = useState(0);
  const [amountStr, setAmountStr] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TransactionCategory | undefined>(
    undefined,
  );
  const [dateInput, setDateInput] = useState("");
  const [destinationMemberId, setDestinationMemberId] = useState("");
  const [showMoveConfirm, setShowMoveConfirm] = useState(false);
  const [pendingMovePayload, setPendingMovePayload] = useState<{
    sourceMemberId: string;
    destinationMemberId: string;
    transactionId: string;
    updates: TransactionEditUpdates;
  } | null>(null);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [splitMode, setSplitMode] = useState<SplitMode>("equal");
  const [includeMeInSplit, setIncludeMeInSplit] = useState(true);
  const [customSplitInputs, setCustomSplitInputs] = useState<
    Record<string, string>
  >({});
  const [memberSearch, setMemberSearch] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [showInlineCategory, setShowInlineCategory] = useState(false);
  const [inlineCategoryName, setInlineCategoryName] = useState("");
  const [inlineCategoryEmoji, setInlineCategoryEmoji] = useState("");
  const [inlineCategoryError, setInlineCategoryError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const handleClose = () => {
    if (!isOpen || isSubmittingRef.current) return;
    setShowMoveConfirm(false);
    setPendingMovePayload(null);
    onClose();
  };

  useBackHandler(isOpen, handleClose);
  useBackHandler(isOpen && showMoveConfirm, () => {
    if (!isSubmittingRef.current) setShowMoveConfirm(false);
  });
  const isPaymentSheet = !isEditMode && displayMode === "payment";
  const transition = useModalTransition(isOpen, isPaymentSheet ? 300 : 220);
  const moveConfirmTransition = useModalTransition(showMoveConfirm, 180);
  const swipe = useSwipeToClose({
    isOpen,
    onClose: handleClose,
    panelRef,
    overlayRef,
    ...(isPaymentSheet
      ? {
          thresholdRatio: 0.34,
          minThreshold: 105,
          maxThreshold: 200,
          minFlickDistance: 75,
          closeVelocity: 0.72,
          staleVelocityMs: 90,
          dismissDuration: 300,
          snapBackDuration: 280,
          fadeOnSwipeDismiss: false,
        }
      : {}),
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

    if (consumeDismissedBySwipe()) {
      return;
    }

    overlay.style.transition = "opacity 160ms ease";
    overlay.style.opacity = "0";
    panel.style.transition =
      "transform 200ms cubic-bezier(0.22,1,0.36,1), opacity 160ms ease";
    panel.style.transform = "translate3d(0, 40px, 0)";
    panel.style.opacity = "0";
  }, [consumeDismissedBySwipe, transition.isMounted, transition.isVisible]);

  useEffect(() => {
    if (!isOpen) return;

    isSubmittingRef.current = false;
    setIsSubmitting(false);
    setShowMoveConfirm(false);
    setPendingMovePayload(null);
    setShowInlineCategory(false);
    setInlineCategoryName("");
    setInlineCategoryEmoji("");
    setInlineCategoryError("");

    if (editTransaction) {
      setSubType(editTransaction.type === "dena" ? "received" : "gave");
      setAmount(editTransaction.amount);
      setAmountStr(formatMoneyInput(editTransaction.amount));
      setDescription(editTransaction.description);
      setCategory(editTransaction.category);
      setDateInput(toDateInputValue(editTransaction.date));
      setDestinationMemberId("");
      setSelectedMembers(editMemberId ? [editMemberId] : []);
      setSplitMode("equal");
      setIncludeMeInSplit(false);
      setCustomSplitInputs({});
      setMemberSearch("");
      setSubmitError("");
      return;
    }

    lastEditTransactionRef.current = null;
    setSelectedMembers([]);
    setAmount(0);
    setAmountStr("");
    setDescription("");
    setCategory(undefined);
    setDateInput("");
    setDestinationMemberId("");
    setSubType("gave");
    setSplitMode("equal");
    setIncludeMeInSplit(true);
    setCustomSplitInputs({});
    setMemberSearch("");
    setSubmitError("");
  }, [isOpen, editTransaction, editMemberId]);

  const filteredMembers = useMemo(() => {
    if (!memberSearch.trim()) return members;
    const s = memberSearch.toLowerCase();
    return members.filter(
      (member) =>
        member.name.toLowerCase().includes(s) ||
        member.email?.toLowerCase().includes(s),
    );
  }, [memberSearch, members]);

  const memberLookup = useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members],
  );
  const sourceMember = editMemberId ? memberLookup.get(editMemberId) : undefined;
  const destinationMembers = useMemo(
    () => members.filter((member) => member.id !== editMemberId),
    [members, editMemberId],
  );
  const selectedDestinationMember = destinationMemberId
    ? memberLookup.get(destinationMemberId)
    : undefined;

  const selectedMembersKey = selectedMembers.join("|");
  const isPayment = isEditMode ? true : displayMode === "payment";
  const shouldIncludeMe =
    !isEditMode && !isPayment && includeMeInSplit && selectedMembers.length > 0;
  const shouldShowSplitSection =
    !isEditMode && !isPayment && (selectedMembers.length > 1 || shouldIncludeMe);

  useEffect(() => {
    if (!isOpen) return;

    if (!shouldShowSplitSection) {
      setSplitMode("equal");
      setCustomSplitInputs((prev) =>
        Object.keys(prev).length === 0 ? prev : {},
      );
      return;
    }

    if (splitMode !== "custom") return;

    const activeIds = shouldIncludeMe
      ? [...selectedMembers, SELF_SPLIT_ID]
      : selectedMembers;

    setCustomSplitInputs((prev) => {
      const next: Record<string, string> = {};
      let changed = Object.keys(prev).length !== activeIds.length;

      activeIds.forEach((participantId) => {
        if (prev[participantId] !== undefined) {
          next[participantId] = prev[participantId];
          return;
        }

        // Leave newly added participants empty when already customizing amounts
        // so existing allocations remain untouched and uncorrupted.
        next[participantId] = "";
        changed = true;
      });

      return changed ? next : prev;
    });
  }, [
    isOpen,
    selectedMembers,
    selectedMembersKey,
    shouldIncludeMe,
    shouldShowSplitSection,
    splitMode,
  ]);

  const handleAmountInput = (value: string) => {
    const sanitized = sanitizeMoneyInput(value);
    setAmountStr(sanitized);
    setAmount(parseMoneyInput(sanitized));
    setSubmitError("");
  };

  const handleAmountWheel = (e: React.WheelEvent<HTMLInputElement>) => {
    e.currentTarget.blur();
  };

  const handleStep = (delta: number) => {
    const next = roundMoney(Math.max(0, amount + delta));
    setAmount(next);
    setAmountStr(next === 0 ? "" : formatMoneyInput(next));
    setSubmitError("");
  };

  const toggleMember = (memberId: string) => {
    setSelectedMembers((prev) => {
      if (isPayment) {
        return prev[0] === memberId ? [] : [memberId];
      }

      return prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId];
    });
    setSubmitError("");
  };

  const handleSelectAll = () => {
    const allSelected =
      selectedMembers.length === filteredMembers.length &&
      (isPayment || includeMeInSplit);
    if (allSelected) {
      setSelectedMembers([]);
      if (!isPayment) setIncludeMeInSplit(false);
    } else {
      setSelectedMembers(filteredMembers.map((member) => member.id));
      if (!isPayment) setIncludeMeInSplit(true);
    }
    setSubmitError("");
  };

  const activateCustomSplit = () => {
    setSplitMode("custom");
    setCustomSplitInputs((prev) => {
      const next = { ...prev };
      const plan = buildEqualSplitPlan(
        selectedMembers,
        amount,
        shouldIncludeMe,
      );

      selectedMembers.forEach((memberId) => {
        if (next[memberId] === undefined || !next[memberId].trim()) {
          next[memberId] = formatMoneyInput(plan.memberAmounts[memberId] ?? 0);
        }
      });

      if (
        shouldIncludeMe &&
        (next[SELF_SPLIT_ID] === undefined || !next[SELF_SPLIT_ID].trim())
      ) {
        next[SELF_SPLIT_ID] = formatMoneyInput(plan.selfAmount);
      }

      return next;
    });
    setSubmitError("");
  };

  const handleCustomSplitChange = (memberId: string, value: string) => {
    const sanitized = sanitizeMoneyInput(value);
    setCustomSplitInputs((prev) => ({
      ...prev,
      [memberId]: sanitized,
    }));
    setSubmitError("");
  };

  const getFinalType = (): "lena" | "dena" => {
    if (displayMode === "payment") {
      return subType === "received" ? "dena" : "lena";
    }

    return subType === "received" ? "dena" : "lena";
  };

  const finalType = getFinalType();

  const equalSplitPlan = useMemo(
    () => buildEqualSplitPlan(selectedMembers, amount, shouldIncludeMe),
    [amount, selectedMembers, shouldIncludeMe],
  );

  const customSplitValues = useMemo(
    () => ({
      memberAmounts: selectedMembers.reduce<Record<string, number>>(
        (acc, memberId) => {
          acc[memberId] = parseMoneyInput(customSplitInputs[memberId] ?? "");
          return acc;
        },
        {},
      ),
      selfAmount: shouldIncludeMe
        ? parseMoneyInput(customSplitInputs[SELF_SPLIT_ID] ?? "")
        : 0,
    }),
    [customSplitInputs, selectedMembers, shouldIncludeMe],
  );

  const activeMemberSplitMap = useMemo(
    () =>
      shouldShowSplitSection
        ? splitMode === "custom"
          ? customSplitValues.memberAmounts
          : equalSplitPlan.memberAmounts
        : selectedMembers.length === 1
          ? { [selectedMembers[0]]: roundMoney(amount) }
          : {},
    [
      amount,
      customSplitValues.memberAmounts,
      equalSplitPlan.memberAmounts,
      selectedMembers,
      shouldShowSplitSection,
      splitMode,
    ],
  );

  const selfSplitAmount =
    shouldIncludeMe && shouldShowSplitSection
      ? splitMode === "custom"
        ? customSplitValues.selfAmount
        : equalSplitPlan.selfAmount
      : 0;

  const participantSplitAmounts = useMemo(() => {
    const amounts = selectedMembers.map(
      (memberId) => activeMemberSplitMap[memberId] ?? 0,
    );
    if (shouldIncludeMe && shouldShowSplitSection) {
      amounts.push(selfSplitAmount);
    }
    return amounts;
  }, [
    activeMemberSplitMap,
    selectedMembers,
    selfSplitAmount,
    shouldIncludeMe,
    shouldShowSplitSection,
  ]);

  const splitAllocation = useMemo(
    () => calculateSplitAllocation(amount, participantSplitAmounts),
    [amount, participantSplitAmounts],
  );

  const currentUserDisplayLabel = currentUserName?.trim()
    ? `${currentUserName.trim()} (You)`
    : "You";

  const splitParticipants = useMemo(() => {
    const participants: Array<{
      id: string;
      name: string;
      avatar?: AvatarData;
      isSelf?: boolean;
    }> = [];

    selectedMembers.forEach((memberId) => {
      const member = memberLookup.get(memberId);
      if (member) {
        participants.push({
          id: member.id,
          name: member.name,
          avatar: member.avatar,
        });
      }
    });

    if (shouldIncludeMe) {
      participants.push({
        id: SELF_SPLIT_ID,
        name: currentUserName || "You",
        avatar: currentUserAvatar,
        isSelf: true,
      });
    }

    return participants;
  }, [
    currentUserAvatar,
    currentUserName,
    memberLookup,
    selectedMembers,
    shouldIncludeMe,
  ]);

  const splitError = useMemo(() => {
    if (!amountStr.trim()) return "";
    if (amount > 0 && amount < MIN_AMOUNT) {
      return `Minimum amount is ${formatCurrency(MIN_AMOUNT)}.`;
    }
    if (!shouldShowSplitSection) return "";

    if (splitMode === "custom") {
      const invalidMember = selectedMembers.find(
        (memberId) =>
          toMinorUnits(customSplitValues.memberAmounts[memberId] ?? 0) <= 0,
      );
      if (invalidMember) {
        const memberName =
          memberLookup.get(invalidMember)?.name ?? "Selected member";
        return `${memberName} ko split amount do ya unselect karo.`;
      }

      if (shouldIncludeMe && toMinorUnits(selfSplitAmount) <= 0) {
        return `${currentUserDisplayLabel} ko split amount do ya unselect karo.`;
      }
    }

    if (!splitAllocation.isMatched) {
      return splitAllocation.remaining > 0
        ? `Total amount se ${formatCurrency(splitAllocation.remaining)} kam split hua hai. Sahi se split karo.`
        : `Total amount se ${formatCurrency(splitAllocation.excess)} zyada split hua hai. Sahi se split karo.`;
    }

    return "";
  }, [
    amount,
    amountStr,
    currentUserDisplayLabel,
    customSplitValues.memberAmounts,
    memberLookup,
    selectedMembers,
    selfSplitAmount,
    shouldIncludeMe,
    shouldShowSplitSection,
    splitAllocation,
    splitMode,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;

    if (isEditMode && activeEditTransaction) {
      const trimmedDescription = description.trim();
      if (!trimmedDescription) {
        const message = "Transaction name is required.";
        setSubmitError(message);
        toast.error(message);
        return;
      }

      if (!Number.isFinite(amount) || amount <= 0) {
        const message = "Enter a valid amount greater than 0.";
        setSubmitError(message);
        toast.error(message);
        return;
      }

      if (!isValidDateInput(dateInput)) {
        const message = "Please select a valid date.";
        setSubmitError(message);
        toast.error(message);
        return;
      }

      const nextDate = applyDateInputValue(
        activeEditTransaction.date,
        dateInput,
      );
      const matchedCat = category
        ? availableCategories.find((item) => item.id === category)
        : undefined;
      const nextUpdates: TransactionEditUpdates = {
        type: finalType,
        description: trimmedDescription,
        amount: roundMoney(amount),
        date: nextDate,
        category,
        categoryLabel: matchedCat?.label,
        categoryIcon: matchedCat?.icon,
      };

      if (isMoveMode) {
        if (!editMemberId || !destinationMemberId || destinationMemberId === editMemberId) {
          const message = "Select a destination member.";
          setSubmitError(message);
          toast.error(message);
          return;
        }

        setPendingMovePayload({
          sourceMemberId: editMemberId,
          destinationMemberId,
          transactionId: activeEditTransaction.id,
          updates: nextUpdates,
        });
        setShowMoveConfirm(true);
        return;
      }

      isSubmittingRef.current = true;
      setIsSubmitting(true);
      try {
        // Keep original timestamp untouched unless the user explicitly changed the date.
        const saved = onEditSave?.(activeEditTransaction.id, nextUpdates);
        if (saved !== false) {
          onClose();
        }
      } finally {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
      return;
    }

    if (selectedMembers.length === 0) {
      const message = "Kam se kam ek member select karo.";
      setSubmitError(message);
      toast.error(message);
      return;
    }

    if (amount < MIN_AMOUNT) {
      const message = `Minimum amount is ${formatCurrency(MIN_AMOUNT)}.`;
      setSubmitError(message);
      toast.error(message);
      return;
    }

    if (splitError) {
      setSubmitError(splitError);
      toast.error(splitError);
      return;
    }

    let splits = selectedMembers
      .map<TransactionSplit>((memberId) => ({
        memberId,
        amount: roundMoney(activeMemberSplitMap[memberId] ?? 0),
      }))
      .filter((split) => split.amount > 0);

    if (!isPayment && shouldIncludeMe && subType === "received") {
      splits = splits.map((split) => ({
        ...split,
        amount: roundMoney(amount - split.amount),
      }));
    }

    if (splits.length !== selectedMembers.length) {
      const message = "Har selected member ke liye valid split amount bharo.";
      setSubmitError(message);
      toast.error(message);
      return;
    }

    const desc =
      description.trim() ||
      (category
        ? availableCategories.find((item) => item.id === category)?.label
        : undefined) ||
      (displayMode === "payment" ? "Payment" : "Expense");

    onAdd?.(finalType, amount, desc, splits, category);
    onClose();
  };

  const displayError = submitError || splitError;

  const handleExecuteMove = () => {
    if (isSubmittingRef.current || !pendingMovePayload) return;

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    try {
      const moved = onMoveConfirm?.(
        pendingMovePayload.sourceMemberId,
        pendingMovePayload.destinationMemberId,
        pendingMovePayload.transactionId,
        pendingMovePayload.updates,
      );
      if (moved !== false) {
        setShowMoveConfirm(false);
        setPendingMovePayload(null);
        onClose();
      }
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleInlineCategorySave = () => {
    if (!onAddCategory) return;
    const trimmed = inlineCategoryName.trim();
    if (!trimmed) {
      setInlineCategoryError("Category name is required.");
      return;
    }

    const created = onAddCategory(trimmed, inlineCategoryEmoji);
    if (!created) {
      setInlineCategoryError("Could not add category (check duplicates).");
      return;
    }

    setCategory(created.id);
    setInlineCategoryName("");
    setInlineCategoryEmoji("");
    setInlineCategoryError("");
    setShowInlineCategory(false);
    setSubmitError("");
  };

  if (!transition.isMounted) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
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
          if (isOpen) handleClose();
        }}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        className="surface-glass relative flex max-h-[92vh] max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border-t border-border/70 shadow-2xl safe-bottom"
        style={initialPanelStyle}
      >
        <div
          className="flex shrink-0 cursor-grab justify-center pt-3 pb-1 active:cursor-grabbing touch-none"
          {...swipe.dragHandlers}
        >
          <div className="h-1 w-10 rounded-full bg-border" />
        </div>

        <div
          className="flex shrink-0 items-center justify-between border-b border-border px-4 pt-4 pb-3 touch-none"
          {...swipe.dragHandlers}
        >
          <div className="flex items-center gap-2">
            {isMoveMode ? (
              <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
            ) : isEditMode ? (
              <Pencil className="h-4 w-4 text-muted-foreground" />
            ) : isPayment ? (
              <Wallet className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ShoppingBag className="h-4 w-4 text-muted-foreground" />
            )}
            <h2 className="text-base font-semibold">
              {isMoveMode
                ? "Move Transaction"
                : isEditMode
                  ? "Edit Transaction"
                  : isPayment
                    ? "Payment"
                    : "Expense"}
            </h2>
          </div>
          <button
            type="button"
            onTouchStart={(e) => e.stopPropagation()}
            onClick={handleClose}
            aria-label="Close transaction sheet"
            className="rounded-lg p-1.5 hover:bg-muted"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="app-scrollbar overscroll-contain flex-1 space-y-4 overflow-y-auto px-4 py-4 pr-3 sm:pr-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setSubType("gave");
                  setSubmitError("");
                }}
                className={`rounded-xl border py-2.5 text-sm font-medium transition-colors ${
                  subType === "gave"
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-elevated/70 text-foreground/85 hover:bg-elevated"
                }`}
              >
                {isPayment ? "Gave" : "I Paid"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubType("received");
                  setSubmitError("");
                }}
                className={`rounded-xl border py-2.5 text-sm font-medium transition-colors ${
                  subType === "received"
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : "border-border bg-elevated/70 text-foreground/85 hover:bg-elevated"
                }`}
              >
                {isPayment ? "Received" : "They Paid"}
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted-foreground">
                Amount
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStep(-STEP)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground transition-all hover:bg-muted active:scale-95"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <div className="relative flex-1">
                  <span className="absolute top-1/2 left-3 -translate-y-1/2 text-sm font-mono text-muted-foreground">
                    ₹
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={amountStr}
                    onChange={(e) => handleAmountInput(e.target.value)}
                    onWheel={handleAmountWheel}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-border bg-input py-3 pr-3 pl-7 text-center font-mono text-xl font-bold placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleStep(STEP)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-muted-foreground transition-all hover:bg-muted active:scale-95"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 flex gap-1.5">
                {[100, 200, 500, 1000].map((quickAmount) => (
                  <button
                    key={quickAmount}
                    type="button"
                    onClick={() => {
                      setAmount(quickAmount);
                      setAmountStr(String(quickAmount));
                      setSubmitError("");
                    }}
                    className="flex-1 rounded-lg border border-border py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted"
                  >
                    +{quickAmount}
                  </button>
                ))}
              </div>
              {!isEditMode && (
                <p className="mt-2 text-[11px] text-muted-foreground">
                  Minimum amount: {formatCurrency(MIN_AMOUNT)}
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-xs text-muted-foreground">
                Category
              </label>

              {showInlineCategory && (
                <div className="mb-2.5 space-y-2 rounded-xl border border-border bg-muted/30 p-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inlineCategoryName}
                      onChange={(e) => {
                        setInlineCategoryName(e.target.value);
                        setInlineCategoryError("");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleInlineCategorySave();
                        }
                      }}
                      placeholder="New category name..."
                      className="min-w-0 flex-1 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleInlineCategorySave}
                      className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground active:opacity-80"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowInlineCategory(false);
                        setInlineCategoryName("");
                        setInlineCategoryEmoji("");
                        setInlineCategoryError("");
                      }}
                      className="shrink-0 rounded-lg bg-muted px-2.5 py-1.5 text-xs text-foreground"
                    >
                      Cancel
                    </button>
                  </div>
                  <CategoryEmojiInput
                    value={inlineCategoryEmoji}
                    onChange={setInlineCategoryEmoji}
                    onSubmitEnter={handleInlineCategorySave}
                    compact
                  />
                  {inlineCategoryError && (
                    <p className="text-[11px] text-danger">
                      {inlineCategoryError}
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {availableCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategory(category === cat.id ? undefined : cat.id);
                      setSubmitError("");
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs transition-all ${
                      category === cat.id
                        ? `${cat.color} border-current ring-1 ring-current/30 font-semibold shadow-xs`
                        : "border-border bg-elevated/85 font-medium text-foreground/90 hover:border-primary/40 hover:bg-elevated"
                    }`}
                  >
                    {cat.icon && <span>{cat.icon}</span>}
                    <span>{cat.label}</span>
                  </button>
                ))}
                {onAddCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowInlineCategory((prev) => !prev);
                      setInlineCategoryName("");
                      setInlineCategoryEmoji("");
                      setInlineCategoryError("");
                    }}
                    aria-label="Add custom category"
                    title="Add custom category"
                    className="inline-flex items-center justify-center rounded-lg border border-dashed border-border bg-elevated/80 px-2.5 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:bg-elevated hover:text-foreground active:scale-95"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-muted-foreground">
                {isEditMode ? "Transaction Name" : "Note (optional)"}
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setSubmitError("");
                }}
                placeholder={
                  isEditMode ? "Enter transaction name..." : "Add a note..."
                }
                className="w-full rounded-xl border border-border bg-input px-3 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            {isMoveMode && (
              <div className="space-y-3 rounded-2xl border border-border/80 bg-muted/20 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Current Member</span>
                  <span className="font-semibold text-foreground">
                    {sourceMember?.name ?? "Selected Member"}
                  </span>
                </div>
                <div>
                  <label
                    htmlFor="move-destination-member"
                    className="mb-1.5 block text-xs text-muted-foreground"
                  >
                    Select Destination Member
                  </label>
                  {destinationMembers.length === 0 ? (
                    <p className="rounded-xl border border-border bg-input px-3 py-2.5 text-xs text-muted-foreground">
                      Add another member to move this transaction.
                    </p>
                  ) : (
                    <select
                      id="move-destination-member"
                      value={destinationMemberId}
                      onChange={(e) => {
                        setDestinationMemberId(e.target.value);
                        setSubmitError("");
                      }}
                      className="w-full rounded-xl border border-border bg-input px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    >
                      <option value="">Choose member...</option>
                      {destinationMembers.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            )}

            {isEditMode && (
              <div>
                <label
                  htmlFor="transaction-edit-date"
                  className="mb-1.5 block text-xs text-muted-foreground"
                >
                  Date
                </label>
                <input
                  id="transaction-edit-date"
                  type="date"
                  value={dateInput}
                  onChange={(e) => {
                    setDateInput(e.target.value);
                    setSubmitError("");
                  }}
                  className="w-full rounded-xl border border-border bg-input px-3 py-2.5 text-sm [color-scheme:light] focus:outline-none focus:ring-1 focus:ring-ring dark:[color-scheme:dark]"
                />
              </div>
            )}

            {!isEditMode && (
              <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs text-muted-foreground">
                  {isPayment
                    ? subType === "received"
                      ? "Kisse liya?"
                      : "Kisko diya?"
                    : subType === "received"
                      ? "Kisne pay kiya?"
                      : "Kiske liye pay kiya?"}
                </label>
                <div className="flex items-center gap-2">
                  {shouldShowSplitSection && (
                    <span className="rounded-full bg-foreground/6 px-2 py-1 text-[11px] font-medium text-foreground">
                      Split On
                    </span>
                  )}
                  {!isPayment && members.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="text-xs text-muted-foreground"
                    >
                      {selectedMembers.length === filteredMembers.length &&
                      includeMeInSplit
                        ? "None"
                        : "All"}
                    </button>
                  )}
                </div>
              </div>

              {members.length > 4 && (
                <div className="relative mb-2">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search..."
                    className="w-full rounded-lg border border-border bg-input py-2 pr-3 pl-8 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </div>
              )}

              <div className="app-scrollbar app-scrollbar-compact max-h-40 space-y-1 overflow-y-auto pr-1">
                {!isPayment &&
                  (!memberSearch.trim() ||
                    (currentUserName || "You")
                      .toLowerCase()
                      .includes(memberSearch.toLowerCase()) ||
                    "you".includes(memberSearch.toLowerCase())) && (
                    <button
                      type="button"
                      onClick={() => {
                        setIncludeMeInSplit((prev) => !prev);
                        setSubmitError("");
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
                        includeMeInSplit
                          ? "border-primary/45 bg-primary/10"
                          : "border-border bg-card hover:bg-elevated/50"
                      }`}
                    >
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                          includeMeInSplit
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-muted-foreground/45"
                        }`}
                      >
                        {includeMeInSplit && (
                          <Check className="h-3 w-3" />
                        )}
                      </div>
                      <Avatar
                        name={currentUserName || "You"}
                        avatar={currentUserAvatar}
                        size="sm"
                        className="h-7 w-7"
                      />
                      <div className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
                        <span className="truncate text-sm">
                          {currentUserName || "You"}
                        </span>
                        <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          (You)
                        </span>
                      </div>
                    </button>
                  )}

                {members.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    Pehle members add karo
                  </p>
                ) : filteredMembers.length === 0 ? (
                  <p className="py-4 text-center text-xs text-muted-foreground">
                    Koi nahi mila
                  </p>
                ) : (
                  filteredMembers.map((member) => {
                    const selected = selectedMembers.includes(member.id);

                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => toggleMember(member.id)}
                        className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
                          selected
                            ? "border-primary/45 bg-primary/10"
                            : "border-border bg-card hover:bg-elevated/50"
                        }`}
                      >
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/45"
                          }`}
                        >
                          {selected && (
                            <Check className="h-3 w-3" />
                          )}
                        </div>
                        <Avatar
                          name={member.name}
                          avatar={member.avatar}
                          size="sm"
                          className="h-7 w-7"
                        />
                        <span className="flex-1 truncate text-left text-sm">
                          {member.name}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
              </div>
            )}

            {shouldShowSplitSection && (
              <div className="space-y-3 rounded-2xl border border-border bg-elevated/60 p-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold sm:text-base">
                      Split Amount
                    </p>
                    <p className="text-[11px] leading-snug text-muted-foreground">
                      {includeMeInSplit
                        ? "Selected members ke saath tumhara share bhi count hoga."
                        : "Auto equal split ya custom member-wise amount."}
                    </p>
                  </div>
                  <div className="grid w-full grid-cols-2 rounded-xl border border-border bg-card p-1 text-xs sm:w-auto sm:min-w-[168px] sm:text-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setSplitMode("equal");
                        setCustomSplitInputs({});
                        setSubmitError("");
                      }}
                      className={`min-w-0 rounded-lg px-3 py-1.5 font-medium transition-colors ${
                        splitMode === "equal"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Equal
                    </button>
                    <button
                      type="button"
                      onClick={activateCustomSplit}
                      className={`min-w-0 rounded-lg px-3 py-1.5 font-medium transition-colors ${
                        splitMode === "custom"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Custom
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {splitParticipants.map((participant) => {
                    const displayAmount =
                      splitMode === "custom"
                        ? (customSplitInputs[participant.id] ?? "")
                        : formatCurrency(
                            participant.isSelf
                              ? equalSplitPlan.selfAmount
                              : (equalSplitPlan.memberAmounts[participant.id] ??
                                  0),
                          );

                    return (
                      <div
                        key={participant.id}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-border/80 bg-card px-3 py-2"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <Avatar
                            name={participant.name}
                            avatar={participant.avatar}
                            size="sm"
                            className="h-7 w-7"
                          />
                          <span className="min-w-0 truncate text-sm font-medium">
                            {participant.name}
                          </span>
                          {participant.isSelf && (
                            <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                              (You)
                            </span>
                          )}
                        </div>
                        {splitMode === "custom" ? (
                          <div className="relative w-24 shrink-0 sm:w-28">
                            <span className="absolute top-1/2 left-2.5 -translate-y-1/2 text-xs font-mono text-muted-foreground">
                              ₹
                            </span>
                            <input
                              type="text"
                              inputMode="decimal"
                              aria-label={`${participant.name}${participant.isSelf ? " (You)" : ""} split amount`}
                              value={displayAmount}
                              onChange={(e) =>
                                handleCustomSplitChange(
                                  participant.id,
                                  e.target.value,
                                )
                              }
                              placeholder="0.00"
                              className="w-full rounded-xl border border-border bg-input py-1.5 pr-2.5 pl-6 text-right text-sm font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            />
                          </div>
                        ) : (
                          <span className="shrink-0 text-sm font-semibold font-mono">
                            {displayAmount}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-border/80 pt-2.5">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/[0.07] px-3 py-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                        Total
                      </span>
                      {splitMode === "custom" && (
                        <p className="text-[11px] text-muted-foreground">
                          of {formatCurrency(amount)}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold font-mono sm:text-base">
                        {formatCurrency(splitAllocation.allocatedTotal)}
                      </p>
                      {splitMode === "custom" && (
                        <p
                          className={`text-[11px] font-medium ${
                            splitAllocation.isMatched
                              ? "text-success"
                              : splitAllocation.remaining > 0
                                ? "text-amber"
                                : "text-danger"
                          }`}
                        >
                          {splitAllocation.isMatched
                            ? "Matched"
                            : splitAllocation.remaining > 0
                              ? `Remaining: ${formatCurrency(splitAllocation.remaining)}`
                              : `Excess: ${formatCurrency(splitAllocation.excess)}`}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="shrink-0 border-t border-border px-4 pt-3 pb-4">
            {(isEditMode ? amount > 0 : selectedMembers.length > 0 && amount > 0) && (
              <div className="mb-3 flex flex-col gap-2 rounded-2xl border border-border/80 bg-muted/15 px-3 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span className="leading-relaxed text-muted-foreground">
                  {isEditMode
                    ? "1 transaction"
                    : isPayment
                      ? "1 member"
                      : !shouldShowSplitSection && selectedMembers.length === 1
                        ? "1 member"
                        : splitMode === "custom"
                          ? `Custom split • ${selectedMembers.length} member${
                              selectedMembers.length === 1 ? "" : "s"
                            }${shouldIncludeMe ? " + you" : ""}`
                          : `Equal split • ${selectedMembers.length} member${
                              selectedMembers.length === 1 ? "" : "s"
                            }${shouldIncludeMe ? " + you" : ""}`}
                </span>
                <span
                  className={`shrink-0 text-base font-mono font-bold ${
                    finalType === "lena" ? "text-success" : "text-danger"
                  }`}
                >
                  {finalType === "lena" ? "Lena" : "Dena"}:{" "}
                  {formatCurrency(amount)}
                </span>
              </div>
            )}

            {displayError && (
              <div className="mb-3 rounded-xl border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger">
                {displayError}
              </div>
            )}

            <button
              type="submit"
              disabled={
                isEditMode
                  ? isSubmitting
                  : amount < MIN_AMOUNT ||
                    selectedMembers.length === 0 ||
                    Boolean(splitError)
              }
              className={`w-full rounded-xl py-3 text-sm font-medium text-white transition-opacity disabled:opacity-40 ${
                finalType === "lena" ? "bg-success" : "bg-danger"
              }`}
            >
              {isMoveMode
                ? isSubmitting
                  ? "Moving..."
                  : "Move Transaction"
                : isEditMode
                  ? isSubmitting
                    ? "Saving..."
                    : "Save Changes"
                  : `Add ${isPayment ? "Payment" : "Expense"}`}
            </button>
          </div>
        </form>
      </div>

      {moveConfirmTransition.isMounted && pendingMovePayload && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/55"
            style={{
              opacity: moveConfirmTransition.isVisible ? 1 : 0,
              transition: "opacity 140ms ease",
            }}
            onClick={() => {
              if (!isSubmittingRef.current) setShowMoveConfirm(false);
            }}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="move-transaction-confirm-title"
            className="relative w-full max-w-sm rounded-2xl border border-border bg-popover p-5 shadow-2xl"
            style={{
              transform: `translate3d(0, ${moveConfirmTransition.isVisible ? 0 : 12}px, 0)`,
              opacity: moveConfirmTransition.isVisible ? 1 : 0,
              transition:
                "transform 180ms cubic-bezier(0.22,1,0.36,1), opacity 140ms ease",
            }}
          >
            <h3
              id="move-transaction-confirm-title"
              className="mb-2 text-lg font-semibold"
            >
              Move Transaction?
            </h3>
            <p className="mb-3 text-sm text-muted-foreground">
              Are you sure you want to move this transaction from{" "}
              <span className="font-semibold text-foreground">
                {sourceMember?.name ?? "Source Member"}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-foreground">
                {selectedDestinationMember?.name ?? "Destination Member"}
              </span>
              ?
            </p>
            <div className="mb-5 rounded-xl border border-border bg-muted/30 px-3 py-2.5 text-xs">
              <p className="font-medium text-foreground break-words">
                {pendingMovePayload.updates.description}
              </p>
              <p
                className={`mt-1 font-mono font-semibold ${
                  pendingMovePayload.updates.type === "lena"
                    ? "text-success"
                    : "text-danger"
                }`}
              >
                {pendingMovePayload.updates.type === "lena" ? "+" : "-"}
                {formatCurrency(pendingMovePayload.updates.amount)}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowMoveConfirm(false)}
                className="flex-1 rounded-lg bg-muted py-2.5 text-sm font-medium text-foreground disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleExecuteMove}
                className="flex-1 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {isSubmitting ? "Moving..." : "Confirm Move"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
