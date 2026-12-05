import {
  CategoryItem,
  Member,
  calculateTransactionSummary,
  isTransactionCleared,
  resolveTransactionCategory,
  roundMoney,
} from "./store";

export type LedgerSummary = {
  totalLena: number;
  totalDena: number;
  balance: number;
};

export type LedgerStatementKind = "ledger" | "clearance";

export interface LedgerStatementRow {
  id: string;
  date: string;
  formattedDate: string;
  description: string;
  categoryLabel: string;
  type: "lena" | "dena";
  amount: number;
  balanceAfter: number;
  isCleared: boolean;
}

export interface LedgerStatementData {
  kind: LedgerStatementKind;
  memberName: string;
  memberEmail?: string;
  senderName?: string;
  generatedAtIso: string;
  generatedTimestamp: string;
  statementDateRange?: string;
  clearanceDate?: string;
  totalTransactions: number;
  activeCount: number;
  clearedCount: number;
  summary: LedgerSummary;
  rows: LedgerStatementRow[];
  fileName: string;
}

const indianNumberFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatIndianCurrency(amount: number): string {
  return `₹${indianNumberFormatter.format(Math.abs(roundMoney(amount)))}`;
}

export function formatSignedIndianCurrency(amount: number): string {
  const rounded = roundMoney(amount);
  if (rounded === 0) return formatIndianCurrency(0);
  const sign = rounded > 0 ? "+" : "-";
  return `${sign} ${formatIndianCurrency(rounded)}`;
}

export function formatStatementDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatStatementTimestamp(value: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(value);
}

export function sanitizeFilenameSegment(value: string, fallback = "Member"): string {
  const normalized = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return normalized || fallback;
}

export function buildLedgerStatementFilename(
  memberName: string,
  kind: LedgerStatementKind = "ledger",
  date: Date = new Date(),
): string {
  const safeName = sanitizeFilenameSegment(memberName, "Member");
  const typeLabel = kind === "clearance" ? "Clearance" : "Ledger";
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `Hisaab-Kitaab_${safeName}_${typeLabel}_${yyyy}-${mm}-${dd}.pdf`;
}

export function getPdfBalanceDirection(balance: number): {
  label: string;
  description: string;
  tone: "lena" | "dena" | "settled";
} {
  const rounded = roundMoney(balance);
  if (rounded > 0) {
    return {
      label: "Net Balance (Lena)",
      description: "Amount due to you",
      tone: "lena",
    };
  }
  if (rounded < 0) {
    return {
      label: "Net Balance (Dena)",
      description: "Amount you need to pay",
      tone: "dena",
    };
  }
  return {
    label: "Net Balance (Settled)",
    description: "No pending balance",
    tone: "settled",
  };
}

export function buildLedgerStatementData(params: {
  member: Member;
  categories: CategoryItem[];
  senderName?: string;
  kind?: LedgerStatementKind;
  generatedAt?: Date;
  clearanceDate?: string;
}): LedgerStatementData {
  const {
    member,
    categories,
    senderName,
    kind = "ledger",
    generatedAt = new Date(),
    clearanceDate,
  } = params;

  const summaryResult = calculateTransactionSummary(member.transactions);
  const summary: LedgerSummary = {
    totalLena: roundMoney(summaryResult.totalLena),
    totalDena: roundMoney(summaryResult.totalDena),
    balance: roundMoney(summaryResult.balance),
  };

  // Compute running balance chronologically (oldest to newest), skipping cleared transactions
  const balanceAfterTransaction = new Map<string, number>();
  let runningBalance = 0;

  const chronological = [...member.transactions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  chronological.forEach((transaction) => {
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

  // Derive accurate statement date range from valid transaction timestamps
  const validTimestamps = chronological
    .map((t) => new Date(t.date).getTime())
    .filter((ms) => Number.isFinite(ms));

  let statementDateRange: string | undefined;
  if (validTimestamps.length > 0) {
    const startLabel = formatStatementDate(new Date(validTimestamps[0]));
    const endLabel = formatStatementDate(
      new Date(validTimestamps[validTimestamps.length - 1]),
    );
    statementDateRange =
      startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`;
  }

  // Sort display rows newest-first to match member-detail view
  const sortedNewestFirst = [...member.transactions].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  const rows: LedgerStatementRow[] = sortedNewestFirst.map((transaction) => {
    const resolvedCategory = resolveTransactionCategory(transaction, categories);
    const cleanedDesc = transaction.description
      ? transaction.description.replace(/\s+/g, " ").trim()
      : "";

    return {
      id: transaction.id,
      date: transaction.date,
      formattedDate: formatStatementDate(transaction.date),
      description: cleanedDesc || "—",
      categoryLabel: resolvedCategory?.label?.trim() || "General",
      type: transaction.type,
      amount: roundMoney(transaction.amount),
      balanceAfter: balanceAfterTransaction.get(transaction.id) ?? 0,
      isCleared: isTransactionCleared(transaction),
    };
  });

  const cleanMemberName = member.name.trim() || "Member";
  const cleanSenderName = senderName?.trim() || undefined;
  const cleanEmail = member.email?.trim() || undefined;

  return {
    kind,
    memberName: cleanMemberName,
    memberEmail: cleanEmail,
    senderName: cleanSenderName,
    generatedAtIso: generatedAt.toISOString(),
    generatedTimestamp: formatStatementTimestamp(generatedAt),
    statementDateRange,
    clearanceDate:
      kind === "clearance"
        ? clearanceDate?.trim() || formatStatementDate(generatedAt)
        : undefined,
    totalTransactions: member.transactions.length,
    activeCount: summaryResult.activeCount,
    clearedCount: summaryResult.clearedCount,
    summary,
    rows,
    fileName: buildLedgerStatementFilename(cleanMemberName, kind, generatedAt),
  };
}
