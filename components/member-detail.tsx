"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AvatarData } from "@/lib/avatar";
import {
  Member,
  CategoryItem,
  Transaction,
  TransactionEditUpdates,
  calculateBalance,
  calculateTransactionSummary,
  formatCurrency,
  formatDate,
  formatTransactionMonth,
  getTransactionMonthKey,
  isTransactionCleared,
  resolveTransactionCategory,
  roundMoney,
} from "@/lib/store";
import { Avatar } from "./avatar";
import { MonthFilterSheet } from "./month-filter-sheet";
import { AddMemberModal } from "./add-member-modal";
import { AddTransactionModal } from "./add-transaction-modal";
import {
  ArrowLeft,
  ArrowRightLeft,
  Download,
  Info,
  MoreHorizontal,
  Pencil,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarRange,
  Check,
  Undo2,
  Mail,
  Send,
  UserPen,
  X,
} from "lucide-react";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";

interface MemberDetailProps {
  member: Member;
  members: Member[];
  categories: CategoryItem[];
  userName: string;
  onBack: () => void;
  onUpdateTransaction: (
    memberId: string,
    transactionId: string,
    updates: TransactionEditUpdates,
  ) => boolean | void;
  onMoveTransaction: (
    sourceMemberId: string,
    destinationMemberId: string,
    transactionId: string,
    updates: TransactionEditUpdates,
  ) => boolean | void;
  onDeleteTransaction: (transactionId: string) => void;
  onClearAllTransactions: (memberId: string) => boolean | void;
  onToggleTransactionCleared: (
    transactionId: string,
    shouldClear: boolean,
  ) => void;
  onDeleteMember: () => void;
  onUpdateMember: (
    memberId: string,
    name: string,
    email: string,
    avatar?: AvatarData,
  ) => void;
  onAddCategory?: (label: string, icon?: string) => CategoryItem | null;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getDialogTransitionStyles(isVisible: boolean): {
  overlay: React.CSSProperties;
  dialog: React.CSSProperties;
} {
  return {
    overlay: {
      opacity: isVisible ? 1 : 0,
      transition: "opacity 140ms ease",
    },
    dialog: {
      transform: `translate3d(0, ${isVisible ? 0 : 10}px, 0)`,
      opacity: isVisible ? 1 : 0.98,
      transition:
        "transform 180ms cubic-bezier(0.22,1,0.36,1), opacity 140ms ease",
      willChange: "transform, opacity",
      backfaceVisibility: "hidden",
    },
  };
}

export function MemberDetail({
  member,
  members,
  categories,
  userName,
  onBack,
  onUpdateTransaction,
  onMoveTransaction,
  onDeleteTransaction,
  onClearAllTransactions,
  onToggleTransactionCleared,
  onDeleteMember,
  onUpdateMember,
  onAddCategory,
}: MemberDetailProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);
  const isSendingClearanceRef = useRef(false);
  const [transactionModalState, setTransactionModalState] = useState<{
    transaction: Transaction;
    actionMode: "edit" | "move";
  } | null>(null);
  const [menuState, setMenuState] = useState<{
    transaction: Transaction;
    top: number;
    right: number;
  } | null>(null);
  const lastMenuStateRef = useRef(menuState);
  if (menuState) {
    lastMenuStateRef.current = menuState;
  }
  const [fullNameTransaction, setFullNameTransaction] =
    useState<Transaction | null>(null);
  const [transactionToDelete, setTransactionToDelete] =
    useState<Transaction | null>(null);
  const [showMonthFilter, setShowMonthFilter] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [showEmailCapture, setShowEmailCapture] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [emailError, setEmailError] = useState("");
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSentSuccess, setEmailSentSuccess] = useState(false);

  const [showEditSheet, setShowEditSheet] = useState(false);

  useBackHandler(showDeleteConfirm, () => setShowDeleteConfirm(false));
  useBackHandler(showClearAllConfirm, () => {
    if (!isClearingAll) setShowClearAllConfirm(false);
  });
  useBackHandler(menuState !== null, () => setMenuState(null));
  useBackHandler(fullNameTransaction !== null, () =>
    setFullNameTransaction(null),
  );
  useBackHandler(transactionToDelete !== null, () =>
    setTransactionToDelete(null),
  );
  const deleteConfirmTransition = useModalTransition(showDeleteConfirm, 180);
  const clearAllConfirmTransition = useModalTransition(
    showClearAllConfirm,
    180,
  );
  const menuTransition = useModalTransition(menuState !== null, 160);
  const fullNameTransition = useModalTransition(
    fullNameTransaction !== null,
    180,
  );
  const transactionDeleteTransition = useModalTransition(
    transactionToDelete !== null,
    180,
  );
  const closeEmailCapture = () => {
    if (isSendingEmail) return;
    setShowEmailCapture(false);
    setEmailError("");
  };
  useBackHandler(showEmailCapture, closeEmailCapture);
  const emailCaptureTransition = useModalTransition(showEmailCapture, 180);

  const closeEditSheet = () => setShowEditSheet(false);

  const { totalLena, totalDena, activeCount, clearedCount } =
    calculateTransactionSummary(member.transactions);
  const balance = calculateBalance(member);
  const isPositive = balance >= 0;
  const monthOptions = useMemo(() => {
    const counts = new Map<string, number>();

    member.transactions.forEach((transaction) => {
      const monthKey = getTransactionMonthKey(transaction.date);
      counts.set(monthKey, (counts.get(monthKey) ?? 0) + 1);
    });

    return Array.from(counts.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([key, count]) => ({
        key,
        label: formatTransactionMonth(key),
        count,
      }));
  }, [member.transactions]);

  const filteredTransactions = useMemo(() => {
    if (selectedMonth === "all") return member.transactions;

    return member.transactions.filter(
      (transaction) =>
        getTransactionMonthKey(transaction.date) === selectedMonth,
    );
  }, [member.transactions, selectedMonth]);

  const outstandingAfterTransaction = useMemo(() => {
    const balances = new Map<string, number>();
    let runningBalance = 0;

    [...member.transactions]
      .sort(
        (a, b) =>
          new Date(a.date).getTime() - new Date(b.date).getTime(),
      )
      .forEach((transaction) => {
        if (!isTransactionCleared(transaction)) {
          runningBalance = roundMoney(
            runningBalance +
              (transaction.type === "lena"
                ? transaction.amount
                : -transaction.amount),
          );
        }

        balances.set(transaction.id, runningBalance);
      });

    return balances;
  }, [member.transactions]);

  useEffect(() => {
    if (selectedMonth === "all") return;

    const monthStillExists = monthOptions.some(
      (option) => option.key === selectedMonth,
    );

    if (!monthStillExists) {
      setSelectedMonth("all");
    }
  }, [monthOptions, selectedMonth]);

  const createPdfDocument = async () => {
    if (typeof window === "undefined") return;
    const { default: jsPDF } = await import("jspdf");
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 40;
    const contentWidth = pageWidth - margin * 2;
    const footerY = pageHeight - 24;
    const generatedAt = new Date();
    const generatedTimestamp = new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(generatedAt);
    const fileTimestamp = `${generatedAt.getFullYear()}-${String(
      generatedAt.getMonth() + 1,
    ).padStart(
      2,
      "0",
    )}-${String(generatedAt.getDate()).padStart(2, "0")}_${String(
      generatedAt.getHours(),
    ).padStart(2, "0")}-${String(generatedAt.getMinutes()).padStart(2, "0")}`;
    const pdfCurrencyFormatter = new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    const formatPdfDate = (value: string) =>
      new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    const formatPdfCurrency = (value: number) =>
      `Rs. ${pdfCurrencyFormatter.format(Math.abs(roundMoney(value)))}`;
    const formatSignedPdfCurrency = (value: number) =>
      `${value >= 0 ? "+" : "-"} ${formatPdfCurrency(value)}`;
    const cleanText = (value: string) =>
      value.replace(/\s+/g, " ").trim() || "-";
    const columns = [
      { key: "date", label: "Date", width: 62 },
      { key: "note", label: "Note", width: 148 },
      { key: "category", label: "Category", width: 70 },
      { key: "credit", label: "Credit (+)", width: 75 },
      { key: "debit", label: "Debit (-)", width: 75 },
      { key: "balance", label: "After this", width: 85 },
    ] as const;
    const columnX = columns.reduce<Record<string, number>>(
      (acc, column, idx) => {
        acc[column.key] =
          idx === 0
            ? margin
            : acc[columns[idx - 1].key] + columns[idx - 1].width;
        return acc;
      },
      {},
    );
    const sortedTransactions = [...member.transactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
    const balanceAfterTransaction = new Map<string, number>();
    let runningBalance = 0;

    [...member.transactions]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .forEach((transaction) => {
        if (!isTransactionCleared(transaction)) {
          runningBalance = roundMoney(
            runningBalance +
              (transaction.type === "lena"
                ? transaction.amount
                : -transaction.amount),
          );
        }

        balanceAfterTransaction.set(transaction.id, runningBalance);
      });
    const tableBottomY = pageHeight - 62;
    const balanceLabel = balance >= 0 ? "Lena" : "Dena";
    const balanceColor: [number, number, number] =
      balance >= 0 ? [22, 163, 74] : [220, 38, 38];

    const drawSummaryCard = (
      x: number,
      y: number,
      width: number,
      title: string,
      value: string,
      color: [number, number, number],
    ) => {
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, y, width, 62, 12, 12, "FD");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(title, x + 14, y + 18);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.setTextColor(color[0], color[1], color[2]);
      doc.text(value, x + 14, y + 42);
    };

    const drawTableHeader = (y: number) => {
      doc.setFillColor(15, 23, 42);
      doc.rect(margin, y, contentWidth, 26, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(255, 255, 255);
      columns.forEach((column, idx) => {
        const textX =
          column.key === "credit" ||
          column.key === "debit" ||
          column.key === "balance"
            ? columnX[column.key] + column.width - 10
            : columnX[column.key] + 10;
        doc.text(column.label, textX, y + 17, {
          align:
            column.key === "credit" ||
            column.key === "debit" ||
            column.key === "balance"
              ? "right"
              : "left",
        });
        if (idx < columns.length - 1) {
          doc.setDrawColor(51, 65, 85);
          doc.line(
            columnX[column.key] + column.width,
            y,
            columnX[column.key] + column.width,
            y + 26,
          );
        }
      });
    };

    const drawPageFrame = (pageNumber: number, withSummary: boolean) => {
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, pageWidth, 84, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text("Hisaab Kitaab", margin, 36);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Member ledger for ${member.name}`, margin, 56);
      doc.text(`Generated at ${generatedTimestamp}`, pageWidth - margin, 36, {
        align: "right",
      });
      doc.text(`Page ${pageNumber}`, pageWidth - margin, 56, {
        align: "right",
      });

      doc.setTextColor(15, 23, 42);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Member: ${member.name}`, margin, 108);
      doc.text(
        clearedCount > 0
          ? `Open: ${activeCount} / Cleared: ${clearedCount}`
          : `Transactions: ${member.transactions.length}`,
        margin,
        124,
      );
      if (member.email) {
        doc.text(`Email: ${member.email}`, pageWidth - margin, 108, {
          align: "right",
        });
      }

      if (withSummary) {
        const gap = 12;
        const cardWidth = (contentWidth - gap * 2) / 3;
        const summaryY = 146;
        drawSummaryCard(
          margin,
          summaryY,
          cardWidth,
          `Net Balance (${balanceLabel})`,
          formatSignedPdfCurrency(balance),
          balanceColor,
        );
        drawSummaryCard(
          margin + cardWidth + gap,
          summaryY,
          cardWidth,
          "Total Credit",
          `+ ${formatPdfCurrency(totalLena)}`,
          [22, 163, 74],
        );
        drawSummaryCard(
          margin + (cardWidth + gap) * 2,
          summaryY,
          cardWidth,
          "Total Debit",
          `- ${formatPdfCurrency(totalDena)}`,
          [220, 38, 38],
        );
        drawTableHeader(232);
        return 258;
      }

      drawTableHeader(146);
      return 172;
    };

    const ensureTableSpace = (requiredHeight: number, currentY: number) => {
      if (currentY + requiredHeight <= tableBottomY) {
        return currentY;
      }

      doc.addPage();
      pageNumber += 1;
      return drawPageFrame(pageNumber, false);
    };

    const drawTransactionRow = (
      transaction: Transaction,
      rowIndex: number,
      y: number,
    ) => {
      const categoryLabel =
        resolveTransactionCategory(transaction, categories)?.label ?? "General";
      const transactionNote = isTransactionCleared(transaction)
        ? `${cleanText(transaction.description)} [Cleared]`
        : cleanText(transaction.description);
      const noteLines = doc.splitTextToSize(
        transactionNote,
        columns[1].width - 20,
      );
      const rowHeight = Math.max(34, noteLines.length * 12 + 14);
      const centeredY = y + rowHeight / 2 + 3;
      const noteY = y + 18;
      const creditText =
        transaction.type === "lena"
          ? `+ ${formatPdfCurrency(transaction.amount)}`
          : "—";
      const debitText =
        transaction.type === "dena"
          ? `- ${formatPdfCurrency(transaction.amount)}`
          : "—";
      const balanceAfter = balanceAfterTransaction.get(transaction.id) ?? 0;
      const balanceAfterText = isTransactionCleared(transaction)
        ? "Cleared"
        : balanceAfter === 0
          ? "Settled"
          : `${balanceAfter > 0 ? "+" : "-"} ${formatPdfCurrency(
              balanceAfter,
            )}`;

      if (isTransactionCleared(transaction)) {
        doc.setFillColor(236, 253, 245);
        doc.rect(margin, y, contentWidth, rowHeight, "F");
      } else if (rowIndex % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y, contentWidth, rowHeight, "F");
      }

      doc.setDrawColor(226, 232, 240);
      doc.rect(margin, y, contentWidth, rowHeight);
      columns.slice(0, -1).forEach((column) => {
        doc.line(
          columnX[column.key] + column.width,
          y,
          columnX[column.key] + column.width,
          y + rowHeight,
        );
      });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(
        isTransactionCleared(transaction) ? 71 : 15,
        isTransactionCleared(transaction) ? 85 : 23,
        isTransactionCleared(transaction) ? 105 : 42,
      );
      doc.text(formatPdfDate(transaction.date), columnX.date + 10, centeredY);
      doc.text(categoryLabel, columnX.category + 10, centeredY);
      doc.text(noteLines, columnX.note + 10, noteY);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(
        isTransactionCleared(transaction)
          ? 71
          : transaction.type === "lena"
            ? 22
            : 148,
        isTransactionCleared(transaction)
          ? 85
          : transaction.type === "lena"
            ? 163
            : 163,
        isTransactionCleared(transaction)
          ? 105
          : transaction.type === "lena"
            ? 74
            : 184,
      );
      doc.text(creditText, columnX.credit + columns[3].width - 10, centeredY, {
        align: "right",
      });

      doc.setTextColor(
        isTransactionCleared(transaction)
          ? 71
          : transaction.type === "dena"
            ? 220
            : 148,
        isTransactionCleared(transaction)
          ? 85
          : transaction.type === "dena"
            ? 38
            : 163,
        isTransactionCleared(transaction)
          ? 105
          : transaction.type === "dena"
            ? 38
            : 184,
      );
      doc.text(debitText, columnX.debit + columns[4].width - 10, centeredY, {
        align: "right",
      });

      doc.setTextColor(
        isTransactionCleared(transaction)
          ? 71
          : balanceAfter >= 0
            ? 22
            : 220,
        isTransactionCleared(transaction)
          ? 85
          : balanceAfter >= 0
            ? 163
            : 38,
        isTransactionCleared(transaction)
          ? 105
          : balanceAfter >= 0
            ? 74
            : 38,
      );
      doc.text(
        balanceAfterText,
        columnX.balance + columns[5].width - 10,
        centeredY,
        { align: "right" },
      );

      return y + rowHeight;
    };

    const drawTotalsSection = (y: number) => {
      const totalsRowHeight = 34;
      const netRowHeight = 42;
      let nextY = ensureTableSpace(totalsRowHeight + netRowHeight + 12, y);

      doc.setFillColor(226, 232, 240);
      doc.rect(margin, nextY, contentWidth, totalsRowHeight, "F");
      doc.setDrawColor(203, 213, 225);
      doc.rect(margin, nextY, contentWidth, totalsRowHeight);
      columns.slice(0, -1).forEach((column) => {
        doc.line(
          columnX[column.key] + column.width,
          nextY,
          columnX[column.key] + column.width,
          nextY + totalsRowHeight,
        );
      });

      const totalsY = nextY + totalsRowHeight / 2 + 3;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text("TOTAL", columnX.note + 10, totalsY);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(
        clearedCount > 0
          ? `${activeCount} active / ${clearedCount} cleared`
          : `${sortedTransactions.length} entries`,
        columnX.category + 10,
        totalsY,
      );

      doc.setFont("helvetica", "bold");
      doc.setTextColor(22, 163, 74);
      doc.text(
        `+ ${formatPdfCurrency(totalLena)}`,
        columnX.credit + columns[3].width - 10,
        totalsY,
        { align: "right" },
      );
      doc.setTextColor(220, 38, 38);
      doc.text(
        `- ${formatPdfCurrency(totalDena)}`,
        columnX.debit + columns[4].width - 10,
        totalsY,
        { align: "right" },
      );
      doc.setTextColor(balanceColor[0], balanceColor[1], balanceColor[2]);
      doc.text(
        formatSignedPdfCurrency(balance),
        columnX.balance + columns[5].width - 10,
        totalsY,
        { align: "right" },
      );

      nextY += totalsRowHeight + 10;

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, nextY, contentWidth, netRowHeight, 12, 12, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      doc.text("NET BALANCE", margin + 14, nextY + 18);
      doc.setFontSize(16);
      doc.setTextColor(balanceColor[0], balanceColor[1], balanceColor[2]);
      doc.text(
        `${formatSignedPdfCurrency(balance)} (${balanceLabel.toUpperCase()})`,
        pageWidth - margin - 14,
        nextY + 28,
        { align: "right" },
      );

      return nextY + netRowHeight;
    };

    let pageNumber = 1;
    let yPos = drawPageFrame(pageNumber, true);

    if (sortedTransactions.length === 0) {
      doc.setDrawColor(226, 232, 240);
      doc.rect(margin, yPos, contentWidth, 42);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text("No transactions recorded yet.", margin + 12, yPos + 26);
    } else {
      sortedTransactions.forEach((transaction, index) => {
        const noteLines = doc.splitTextToSize(
          cleanText(transaction.description),
          columns[1].width - 20,
        );
        const rowHeight = Math.max(34, noteLines.length * 12 + 14);
        yPos = ensureTableSpace(rowHeight, yPos);
        yPos = drawTransactionRow(transaction, index, yPos);
      });

      yPos = drawTotalsSection(yPos + 12);
    }

    const pageCount = doc.getNumberOfPages();
    for (let page = 1; page <= pageCount; page += 1) {
      doc.setPage(page);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, footerY - 10, pageWidth - margin, footerY - 10);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generated at ${generatedTimestamp}`, margin, footerY);
      doc.text(`Page ${page} of ${pageCount}`, pageWidth - margin, footerY, {
        align: "right",
      });
    }

    return {
      doc,
      fileName: `${member.name.replace(/\s+/g, "_")}_hisaab_${fileTimestamp}.pdf`,
      summary: {
        totalLena: roundMoney(totalLena),
        totalDena: roundMoney(totalDena),
        balance: roundMoney(balance),
      },
    };
  };

  const handleDownloadPdf = async () => {
    const pdf = await createPdfDocument();
    if (!pdf) return;
    pdf.doc.save(pdf.fileName);
    toast.success("Ledger download started.");
  };

  const sendLedgerToEmail = async (targetEmail: string) => {
    if (typeof window === "undefined" || isSendingEmail) return false;

    if (!navigator.onLine) {
      toast.error("Internet required", {
        description: "Connect to the internet to send email.",
        duration: 3000,
      });
      return false;
    }

    setIsSendingEmail(true);
    setEmailSentSuccess(false);

    try {
      const pdf = await createPdfDocument();
      if (!pdf) return false;

      const pdfDataUri = pdf.doc.output("datauristring");
      const pdfBase64 = pdfDataUri.split(",")[1];

      const response = await fetch("/api/send-ledger", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: targetEmail,
          memberName: member.name,
          fileName: pdf.fileName,
          pdfBase64,
          summary: pdf.summary,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: string;
        ok?: boolean;
      } | null;

      if (!response.ok) {
        throw new Error(data?.error || "Unable to send email right now.");
      }

      toast.success(`Mail Sent!`, {
        description: `Ledger sent to ${targetEmail}`,
        duration: 3000,
      });
      setEmailSentSuccess(true);

      setTimeout(() => {
        setEmailSentSuccess(false);
      }, 2000);

      return true;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to send email right now.";
      toast.error(`Failed to send mail`, {
        description: message,
        duration: 3000,
      });
      return false;
    } finally {
      setIsSendingEmail(false);
    }
  };

  const openEmailCapture = () => {
    setEmailInput(member.email ?? "");
    setEmailError("");
    setShowEmailCapture(true);
  };

  const handleSendEmail = async () => {
    const targetEmail = member.email?.trim().toLowerCase() ?? "";

    if (!targetEmail) {
      // openEditSheet() instead of openEmailCapture() since sending requires email, allow user to edit
      openEditSheet();
      return;
    }

    if (!EMAIL_REGEX.test(targetEmail)) {
      openEditSheet();
      return;
    }

    await sendLedgerToEmail(targetEmail);
  };

  const handleEmailCaptureSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedEmail = emailInput.trim().toLowerCase();
    if (!normalizedEmail) {
      const message = "Email is required";
      setEmailError(message);
      toast.error(message);
      return;
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      const message = "Enter a valid email address";
      setEmailError(message);
      toast.error(message);
      return;
    }

    onUpdateMember(member.id, member.name, normalizedEmail);
    const sent = await sendLedgerToEmail(normalizedEmail);
    if (sent) {
      setShowEmailCapture(false);
      setEmailError("");
    }
  };

  const sendClearanceEmail = async (payload: {
    to: string;
    memberName: string;
    fileName: string;
    pdfBase64: string;
    summary: { totalLena: number; totalDena: number; balance: number };
    senderName: string;
    clearanceDate: string;
  }) => {
    if (typeof window === "undefined" || isSendingClearanceRef.current) return;

    if (!navigator.onLine) {
      toast.error("Cleared, but email could not be sent offline.", {
        description: "Connect to the internet and tap Retry.",
        duration: 6000,
        action: {
          label: "Retry",
          onClick: () => {
            void sendClearanceEmail(payload);
          },
        },
      });
      return;
    }

    isSendingClearanceRef.current = true;
    try {
      const response = await fetch("/api/send-ledger", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...payload,
          kind: "clearance",
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        error?: string;
        ok?: boolean;
      } | null;

      if (!response.ok) {
        throw new Error(data?.error || "Unable to send clearance email.");
      }

      toast.success("Clearance confirmation email sent!", {
        description: `Sent to ${payload.to}`,
        duration: 3000,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to send clearance email.";
      toast.error("Cleared, but email failed to send.", {
        description: message,
        duration: 6000,
        action: {
          label: "Retry",
          onClick: () => {
            void sendClearanceEmail(payload);
          },
        },
      });
    } finally {
      isSendingClearanceRef.current = false;
    }
  };

  const handleConfirmClearAll = async () => {
    if (isClearingAll) return;
    setIsClearingAll(true);

    try {
      const targetEmail = member.email?.trim().toLowerCase() ?? "";
      const hasValidEmail = Boolean(targetEmail && EMAIL_REGEX.test(targetEmail));
      let emailPayload: Parameters<typeof sendClearanceEmail>[0] | null = null;

      if (hasValidEmail) {
        const pdf = await createPdfDocument();
        if (pdf) {
          const pdfBase64 = pdf.doc.output("datauristring").split(",")[1];
          const clearanceDate = new Intl.DateTimeFormat("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }).format(new Date());

          emailPayload = {
            to: targetEmail,
            memberName: member.name,
            fileName: pdf.fileName,
            pdfBase64,
            summary: pdf.summary,
            senderName: userName.trim() || "Hisaab Kitaab User",
            clearanceDate,
          };
        }
      }

      const cleared = onClearAllTransactions(member.id);
      if (cleared !== false) {
        setShowClearAllConfirm(false);
        if (emailPayload) {
          void sendClearanceEmail(emailPayload);
        }
      }
    } finally {
      setIsClearingAll(false);
    }
  };

  const openTransactionMenu = (
    transaction: Transaction,
    triggerEl: HTMLButtonElement,
  ) => {
    const rect = triggerEl.getBoundingClientRect();
    const estimatedMenuHeight = 256;
    const fitsBelow = rect.bottom + 6 + estimatedMenuHeight <= window.innerHeight - 12;
    const top = fitsBelow
      ? rect.bottom + 6
      : Math.max(12, rect.top - estimatedMenuHeight - 6);
    const right = Math.max(12, window.innerWidth - rect.right);

    setMenuState({ transaction, top, right });
  };

  const activeMenuState = menuState ?? (!menuTransition.isVisible ? lastMenuStateRef.current : null);

  const openEditSheet = () => {
    setShowEditSheet(true);
  };

  const { overlay: deleteOverlayStyle, dialog: deleteDialogStyle } =
    getDialogTransitionStyles(deleteConfirmTransition.isVisible);
  const { overlay: clearAllOverlayStyle, dialog: clearAllDialogStyle } =
    getDialogTransitionStyles(clearAllConfirmTransition.isVisible);
  const { overlay: fullNameOverlayStyle, dialog: fullNameDialogStyle } =
    getDialogTransitionStyles(fullNameTransition.isVisible);
  const { overlay: emailOverlayStyle, dialog: emailDialogStyle } =
    getDialogTransitionStyles(emailCaptureTransition.isVisible);
  const {
    overlay: transactionDeleteOverlayStyle,
    dialog: transactionDeleteDialogStyle,
  } = getDialogTransitionStyles(transactionDeleteTransition.isVisible);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b border-border safe-top">
        <div className="flex items-center gap-2 p-3">
          <button
            onClick={onBack}
            className="p-2 -ml-2 rounded-lg hover:bg-muted"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <Avatar name={member.name} avatar={member.avatar} size="sm" />
          <div className="flex-1 min-w-0">
            <h1 className="font-semibold truncate">{member.name}</h1>
            {member.email && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Mail className="w-3 h-3" />
                <span className="truncate">{member.email}</span>
              </div>
            )}
          </div>
          <button
            onClick={openEditSheet}
            className="p-2 -mr-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Edit Member"
          >
            <UserPen className="w-5 h-5" />
          </button>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="p-2 rounded-lg hover:bg-muted text-danger/80 hover:text-danger hover:bg-danger/10 transition-colors"
            aria-label="Delete Member"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Balance Card */}
      <div className="px-3 py-2">
        <div
          className={`p-3.5 rounded-xl border ${isPositive ? "border-success/40 bg-success/15" : "border-danger/40 bg-danger/15"}`}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] text-muted-foreground mb-1 font-semibold uppercase tracking-wider">
                {isPositive ? "Mereko Lena Hai" : "Mereko Dena Hai"}
              </p>
              <p
                className={`text-2xl font-bold font-mono tabular-nums ${isPositive ? "text-success" : "text-danger"}`}
              >
                {formatCurrency(balance)}
              </p>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <button
                onClick={handleDownloadPdf}
                aria-label="Download ledger"
                className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-foreground/70 hover:text-foreground transition-all active:scale-95 shadow-sm border border-black/5 dark:border-white/5 backdrop-blur-sm"
              >
                <Download className="h-[18px] w-[18px]" strokeWidth={2.5} />
              </button>
              <button
                onClick={handleSendEmail}
                disabled={isSendingEmail}
                aria-label={
                  isSendingEmail ? "Sending ledger email" : "Send ledger email"
                }
                className={`flex h-[32px] w-[32px] items-center justify-center rounded-[10px] transition-all active:scale-95 shadow-sm border backdrop-blur-sm disabled:opacity-50 ${
                  emailSentSuccess
                    ? "bg-success/20 border-success/40 text-success"
                    : "bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-foreground/70 hover:text-foreground border-black/5 dark:border-white/5"
                }`}
              >
                {isSendingEmail ? (
                  <svg
                    className="animate-spin h-[18px] w-[18px]"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                ) : emailSentSuccess ? (
                  <Check className="h-[18px] w-[18px]" strokeWidth={2.5} />
                ) : (
                  <Send
                    className="h-[18px] w-[18px] translate-x-[-1px] translate-y-[1px]"
                    strokeWidth={2.5}
                  />
                )}
              </button>
            </div>
          </div>

          <div className="flex gap-3 mt-3 pt-2.5 border-t border-border/50">
            <div className="flex-1">
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium">
                Total Lena
              </p>
              <p className="text-sm font-bold text-success font-mono tabular-nums">
                {formatCurrency(totalLena)}
              </p>
            </div>
            <div className="flex-1">
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium">
                Total Dena
              </p>
              <p className="text-sm font-bold text-danger font-mono tabular-nums">
                {formatCurrency(totalDena)}
              </p>
            </div>
          </div>
          {clearedCount > 0 && (
            <p className="mt-2.5 text-[10px] text-muted-foreground">
              {clearedCount} cleared transaction
              {clearedCount === 1 ? "" : "s"} balance me count nahi ho rahi.
            </p>
          )}
        </div>
      </div>

      {/* Transactions History */}
      <div className="flex-1 px-3 pb-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-xs text-muted-foreground uppercase tracking-wide">
            Transaction History ({filteredTransactions.length})
          </h3>
          {member.transactions.length > 0 && (
            <button
              type="button"
              onClick={() => setShowClearAllConfirm(true)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-danger/25 bg-danger/10 px-2.5 py-1.5 text-[11px] font-semibold text-danger transition-colors hover:bg-danger/15 active:scale-95"
              aria-label="Clear all transactions"
              title="Clear all transactions"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>

        {member.transactions.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-sm">No transactions yet</p>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
              <CalendarRange className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium mb-1">
              No transactions in {formatTransactionMonth(selectedMonth)}
            </p>
            <p className="text-xs text-muted-foreground">
              Dusra month select karo ya All Months dekh lo.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {[...filteredTransactions]
              .sort(
                (a, b) =>
                  new Date(b.date).getTime() - new Date(a.date).getTime(),
              )
              .map((transaction) => (
                <TransactionItem
                  key={transaction.id}
                  transaction={transaction}
                  categories={categories}
                  outstandingBalance={
                    outstandingAfterTransaction.get(transaction.id) ?? 0
                  }
                  onOpenMenu={(triggerEl) =>
                    openTransactionMenu(transaction, triggerEl)
                  }
                />
              ))}
          </div>
        )}
      </div>

      {member.transactions.length > 0 && (
        <button
          type="button"
          onClick={() => setShowMonthFilter(true)}
          className="fixed right-4 z-20 inline-flex items-center gap-2 rounded-full border border-border/80 bg-popover/95 px-4 py-3 text-sm font-semibold text-foreground shadow-[0_18px_40px_-24px_rgba(15,23,42,0.55)] backdrop-blur"
          style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 1rem)" }}
        >
          <CalendarRange className="h-4 w-4 text-muted-foreground" />
          <span>
            {selectedMonth === "all"
              ? "All Months"
              : formatTransactionMonth(selectedMonth)}
          </span>
        </button>
      )}

      {/* Delete Confirmation */}
      {deleteConfirmTransition.isMounted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            style={deleteOverlayStyle}
            onClick={() => setShowDeleteConfirm(false)}
          />
          <div
            className="relative w-full max-w-sm rounded-2xl bg-popover p-5 shadow-2xl"
            style={deleteDialogStyle}
          >
            <h3 className="text-lg font-semibold mb-2">Delete Member?</h3>
            <p className="text-sm text-muted-foreground mb-5">
              This permanently removes {member.name} and all their transaction
              history. You can undo immediately after deleting.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2.5 bg-muted text-foreground rounded-lg font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDeleteMember();
                  setShowDeleteConfirm(false);
                }}
                className="flex-1 py-2.5 bg-danger text-white rounded-lg font-medium"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {transactionDeleteTransition.isMounted && transactionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            style={transactionDeleteOverlayStyle}
            onClick={() => setTransactionToDelete(null)}
          />
          <div
            className="relative w-full max-w-sm rounded-2xl bg-popover p-5 shadow-2xl"
            style={transactionDeleteDialogStyle}
          >
            <h3 className="mb-2 text-lg font-semibold">Delete Transaction?</h3>
            <p className="mb-5 text-sm text-muted-foreground">
              {transactionToDelete?.description} will be removed. You can undo
              immediately after deleting.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setTransactionToDelete(null)}
                className="flex-1 rounded-lg bg-muted py-2.5 font-medium text-foreground"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (transactionToDelete) {
                    onDeleteTransaction(transactionToDelete.id);
                  }
                  setTransactionToDelete(null);
                }}
                className="flex-1 rounded-lg bg-danger py-2.5 font-medium text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <MonthFilterSheet
        isOpen={showMonthFilter}
        title="Transaction Filter"
        selectedKey={selectedMonth}
        totalCount={member.transactions.length}
        options={monthOptions}
        onSelect={setSelectedMonth}
        onClose={() => setShowMonthFilter(false)}
      />

      {emailCaptureTransition.isMounted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            style={emailOverlayStyle}
            onClick={closeEmailCapture}
          />
          <div
            className="relative w-full max-w-md rounded-3xl border border-border bg-popover p-6 shadow-2xl"
            style={emailDialogStyle}
          >
            <div className="mb-5 flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Mail className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-semibold">Email This Ledger</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add an email for {member.name}. We&apos;ll save it to this
                  member and send the ledger there.
                </p>
              </div>
            </div>

            <form onSubmit={handleEmailCaptureSubmit} className="space-y-4">
              {emailError && (
                <div className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
                  {emailError}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm text-muted-foreground">
                  Email Address
                </label>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    setEmailError("");
                  }}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-border bg-input px-3 py-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  autoFocus
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={closeEmailCapture}
                  disabled={isSendingEmail}
                  className="flex-1 rounded-xl bg-muted py-3 text-sm font-medium text-foreground disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSendingEmail}
                  className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {isSendingEmail ? (
                    <>
                      <svg
                        className="animate-spin h-4 w-4"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      <span>Sending...</span>
                    </>
                  ) : (
                    <span>Save & Send</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {clearAllConfirmTransition.isMounted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            style={clearAllOverlayStyle}
            onClick={() => {
              if (!isClearingAll) setShowClearAllConfirm(false);
            }}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="clear-all-transactions-title"
            className="relative w-full max-w-sm rounded-2xl bg-popover p-5 shadow-2xl"
            style={clearAllDialogStyle}
          >
            <h3
              id="clear-all-transactions-title"
              className="mb-2 text-lg font-semibold"
            >
              Clear All Transactions?
            </h3>
            <p className="mb-5 text-sm text-muted-foreground">
              Are you sure you want to clear all transactions for this member?
              This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={isClearingAll}
                onClick={() => setShowClearAllConfirm(false)}
                className="flex-1 rounded-lg bg-muted py-2.5 font-medium text-foreground disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isClearingAll}
                onClick={() => {
                  void handleConfirmClearAll();
                }}
                className="flex-1 rounded-lg bg-danger py-2.5 font-medium text-white disabled:opacity-50"
              >
                {isClearingAll ? "Clearing..." : "Clear All"}
              </button>
            </div>
          </div>
        </div>
      )}

      {fullNameTransition.isMounted && fullNameTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            style={fullNameOverlayStyle}
            onClick={() => setFullNameTransaction(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="full-transaction-name-title"
            className="relative w-full max-w-sm rounded-2xl border border-border bg-popover p-4 shadow-2xl"
            style={fullNameDialogStyle}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3
                id="full-transaction-name-title"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
              >
                Transaction Name
              </h3>
              <button
                type="button"
                onClick={() => setFullNameTransaction(null)}
                aria-label="Close full transaction name"
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="break-words whitespace-pre-wrap text-sm font-medium leading-relaxed text-foreground">
              {fullNameTransaction.description}
            </p>
          </div>
        </div>
      )}

      {/* Unified Three-Dot Action Menu */}
      {menuTransition.isMounted && activeMenuState && (
        <div className="fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-black/45 sm:bg-transparent"
            style={{
              opacity: menuTransition.isVisible ? 1 : 0,
              transition: "opacity 140ms ease",
            }}
            onClick={() => setMenuState(null)}
          />

          {/* Mobile Bottom Sheet */}
          <div
            role="menu"
            aria-label="Transaction actions"
            className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-border bg-popover p-3 shadow-2xl safe-bottom sm:hidden"
            style={{
              transform: `translate3d(0, ${menuTransition.isVisible ? 0 : 18}px, 0)`,
              opacity: menuTransition.isVisible ? 1 : 0,
              transition:
                "transform 180ms cubic-bezier(0.22,1,0.36,1), opacity 140ms ease",
            }}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
            <div className="mb-2 flex items-center justify-between gap-3 border-b border-border px-2 pb-2.5">
              <p className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">
                {activeMenuState.transaction.description}
              </p>
              <span
                className={`shrink-0 font-mono text-xs font-bold ${
                  activeMenuState.transaction.type === "lena"
                    ? "text-success"
                    : "text-danger"
                }`}
              >
                {activeMenuState.transaction.type === "lena" ? "+" : "-"}
                {formatCurrency(activeMenuState.transaction.amount)}
              </span>
            </div>
            <TransactionActionMenuItems
              transaction={activeMenuState.transaction}
              compact={false}
              onViewFullName={() => {
                setFullNameTransaction(activeMenuState.transaction);
                setMenuState(null);
              }}
              onEdit={() => {
                setTransactionModalState({
                  transaction: activeMenuState.transaction,
                  actionMode: "edit",
                });
                setMenuState(null);
              }}
              onToggleCleared={() => {
                onToggleTransactionCleared(
                  activeMenuState.transaction.id,
                  !isTransactionCleared(activeMenuState.transaction),
                );
                setMenuState(null);
              }}
              onMove={() => {
                setTransactionModalState({
                  transaction: activeMenuState.transaction,
                  actionMode: "move",
                });
                setMenuState(null);
              }}
              onDelete={() => {
                setTransactionToDelete(activeMenuState.transaction);
                setMenuState(null);
              }}
            />
          </div>

          {/* Desktop Dropdown */}
          <div
            role="menu"
            aria-label="Transaction actions"
            className="fixed z-50 hidden w-56 rounded-xl border border-border bg-popover p-1.5 shadow-2xl sm:block"
            style={{
              top: activeMenuState.top,
              right: activeMenuState.right,
              transform: `scale(${menuTransition.isVisible ? 1 : 0.96})`,
              opacity: menuTransition.isVisible ? 1 : 0,
              transformOrigin: "top right",
              transition:
                "transform 150ms cubic-bezier(0.22,1,0.36,1), opacity 130ms ease",
            }}
          >
            <TransactionActionMenuItems
              transaction={activeMenuState.transaction}
              compact
              onViewFullName={() => {
                setFullNameTransaction(activeMenuState.transaction);
                setMenuState(null);
              }}
              onEdit={() => {
                setTransactionModalState({
                  transaction: activeMenuState.transaction,
                  actionMode: "edit",
                });
                setMenuState(null);
              }}
              onToggleCleared={() => {
                onToggleTransactionCleared(
                  activeMenuState.transaction.id,
                  !isTransactionCleared(activeMenuState.transaction),
                );
                setMenuState(null);
              }}
              onMove={() => {
                setTransactionModalState({
                  transaction: activeMenuState.transaction,
                  actionMode: "move",
                });
                setMenuState(null);
              }}
              onDelete={() => {
                setTransactionToDelete(activeMenuState.transaction);
                setMenuState(null);
              }}
            />
          </div>
        </div>
      )}

      {/* Edit / Move Transaction reusing AddTransactionModal */}
      <AddTransactionModal
        isOpen={transactionModalState !== null}
        members={members}
        categories={categories}
        mode="payment"
        onAddCategory={onAddCategory}
        editTransaction={transactionModalState?.transaction ?? null}
        editMemberId={member.id}
        transactionActionMode={transactionModalState?.actionMode ?? "edit"}
        onClose={() => setTransactionModalState(null)}
        onEditSave={(transactionId, updates) =>
          onUpdateTransaction(member.id, transactionId, updates)
        }
        onMoveConfirm={(
          sourceMemberId,
          destinationMemberId,
          transactionId,
          updates,
        ) =>
          onMoveTransaction(
            sourceMemberId,
            destinationMemberId,
            transactionId,
            updates,
          )
        }
      />

      {/* Edit Member Sheet using reusable component */}
      <AddMemberModal
        isOpen={showEditSheet}
        members={members}
        onClose={closeEditSheet}
        mode="edit"
        initialName={member.name}
        initialEmail={member.email || ""}
        initialAvatar={member.avatar}
        onAdd={(name, email, avatar) => {
          onUpdateMember(member.id, name, email || "", avatar);
        }}
      />
    </div>
  );
}

function TransactionActionMenuItems({
  transaction,
  compact,
  onViewFullName,
  onEdit,
  onToggleCleared,
  onMove,
  onDelete,
}: {
  transaction: Transaction;
  compact: boolean;
  onViewFullName: () => void;
  onEdit: () => void;
  onToggleCleared: () => void;
  onMove: () => void;
  onDelete: () => void;
}) {
  const isCleared = isTransactionCleared(transaction);
  const itemPadding = compact ? "px-2.5 py-2 text-xs" : "px-3 py-3 text-sm";

  return (
    <div className="space-y-0.5">
      <button
        type="button"
        role="menuitem"
        onClick={onViewFullName}
        className={`flex w-full items-center gap-2.5 rounded-lg text-left font-medium text-foreground transition-colors hover:bg-muted active:bg-muted ${itemPadding}`}
      >
        <Info className="h-4 w-4 shrink-0 text-sky-500 dark:text-sky-400" />
        <span>View Full Transaction Name</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={onEdit}
        className={`flex w-full items-center gap-2.5 rounded-lg text-left font-medium text-foreground transition-colors hover:bg-muted active:bg-muted ${itemPadding}`}
      >
        <Pencil className="h-4 w-4 shrink-0 text-amber-500 dark:text-amber-400" />
        <span>Edit Transaction</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={onToggleCleared}
        className={`flex w-full items-center gap-2.5 rounded-lg text-left font-medium text-foreground transition-colors hover:bg-muted active:bg-muted ${itemPadding}`}
      >
        {isCleared ? (
          <Undo2 className="h-4 w-4 shrink-0 text-success" />
        ) : (
          <Check className="h-4 w-4 shrink-0 text-success" />
        )}
        <span>{isCleared ? "Restore Transaction" : "Mark as Cleared"}</span>
      </button>

      <div className="my-1 h-px bg-border" />

      <button
        type="button"
        role="menuitem"
        onClick={onMove}
        className={`flex w-full items-center gap-2.5 rounded-lg text-left font-medium text-foreground transition-colors hover:bg-muted active:bg-muted ${itemPadding}`}
      >
        <ArrowRightLeft className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
        <span>Move to Another Member</span>
      </button>

      <div className="my-1 h-px bg-border" />

      <button
        type="button"
        role="menuitem"
        onClick={onDelete}
        className={`flex w-full items-center gap-2.5 rounded-lg text-left font-medium text-danger transition-colors hover:bg-danger/10 active:bg-danger/15 ${itemPadding}`}
      >
        <Trash2 className="h-4 w-4 shrink-0 text-danger" />
        <span>Delete Transaction</span>
      </button>
    </div>
  );
}

function TransactionItem({
  transaction,
  categories,
  outstandingBalance,
  onOpenMenu,
}: {
  transaction: Transaction;
  categories: CategoryItem[];
  outstandingBalance: number;
  onOpenMenu: (triggerEl: HTMLButtonElement) => void;
}) {
  const isLena = transaction.type === "lena";
  const isCleared = isTransactionCleared(transaction);
  const cat = resolveTransactionCategory(transaction, categories);

  return (
    <div
      className={`flex items-start gap-2.5 rounded-lg border p-2.5 ${
        isCleared ? "border-success/20 bg-success/5" : "bg-card border-border"
      }`}
    >
      <div
        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-sm ${
          cat ? cat.color : isLena ? "bg-success/10" : "bg-danger/10"
        }`}
      >
        {cat?.icon ? (
          cat.icon
        ) : isLena ? (
          <ArrowDownLeft className="w-3.5 h-3.5 text-success" />
        ) : (
          <ArrowUpRight className="w-3.5 h-3.5 text-danger" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p
            className={`truncate text-sm font-medium ${
              isCleared ? "text-muted-foreground line-through" : ""
            }`}
          >
            {transaction.description}
          </p>
          {isCleared && (
            <span className="shrink-0 rounded-full border border-success/20 bg-success/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-success">
              Cleared
            </span>
          )}
          {cat && (
            <span
              className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded border ${cat.color}`}
            >
              {cat.label}
            </span>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground/90 mt-0.5">
          {formatDate(transaction.date)}
        </p>
        {!isCleared && (
          <p
            className={`mt-0.5 text-[10px] font-semibold ${
              outstandingBalance > 0
                ? "text-success"
                : outstandingBalance < 0
                  ? "text-danger"
                  : "text-muted-foreground"
            }`}
          >
            {outstandingBalance === 0
              ? "After this: settled up"
              : outstandingBalance > 0
                ? `After this: ${formatCurrency(outstandingBalance)} lena hai`
                : `After this: ${formatCurrency(Math.abs(outstandingBalance))} dena hai`}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-start gap-1.5">
        <div className="text-right">
          <p
            className={`font-bold font-mono tabular-nums ${
              isCleared
                ? "text-muted-foreground line-through"
                : isLena
                  ? "text-success"
                  : "text-danger"
            }`}
          >
            {isLena ? "+" : "-"}
            {formatCurrency(transaction.amount)}
          </p>
          {isCleared && (
            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-success">
              cleared
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenMenu(e.currentTarget);
          }}
          aria-label="Transaction actions"
          title="Transaction actions"
          className="-mr-1 -mt-0.5 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
