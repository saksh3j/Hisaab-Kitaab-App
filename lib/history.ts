import {
  CategoryItem,
  Member,
  Transaction,
  formatCurrency,
  getTransactionMonthKey,
  resolveTransactionCategory,
  roundMoney,
  toDateInputValue,
  toMinorUnits,
} from "@/lib/store";

export interface GlobalTransactionEntry {
  transaction: Transaction;
  memberId: string;
  memberName: string;
}

export type TransactionTypeFilter = "all" | "lena" | "dena";

export interface HistoryFilterOptions {
  month: string;
  type: TransactionTypeFilter;
  memberId: string;
  categoryId: string;
  fromDate?: string;
  toDate?: string;
  minAmount?: number | null;
  maxAmount?: number | null;
  search: string;
  categories: CategoryItem[];
}

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateRange(fromDate?: string, toDate?: string): boolean {
  const from = fromDate?.trim() || "";
  const to = toDate?.trim() || "";
  if (from && !DATE_KEY_REGEX.test(from)) return false;
  if (to && !DATE_KEY_REGEX.test(to)) return false;
  if (from && to && from > to) return false;
  return true;
}

export function isValidAmountRange(
  minAmount?: number | null,
  maxAmount?: number | null,
): boolean {
  if (
    minAmount !== undefined &&
    minAmount !== null &&
    (!Number.isFinite(minAmount) || minAmount < 0)
  ) {
    return false;
  }
  if (
    maxAmount !== undefined &&
    maxAmount !== null &&
    (!Number.isFinite(maxAmount) || maxAmount < 0)
  ) {
    return false;
  }
  if (
    minAmount !== undefined &&
    minAmount !== null &&
    maxAmount !== undefined &&
    maxAmount !== null
  ) {
    return toMinorUnits(roundMoney(minAmount)) <= toMinorUnits(roundMoney(maxAmount));
  }
  return true;
}

export interface TransactionDateGroup {
  dateKey: string;
  label: string;
  entries: GlobalTransactionEntry[];
}

export function collectBookTransactions(
  members: Member[],
): GlobalTransactionEntry[] {
  const seen = new Set<string>();
  const entries: GlobalTransactionEntry[] = [];

  members.forEach((member) => {
    member.transactions.forEach((transaction) => {
      const uniqueKey = `${member.id}:${transaction.id}`;
      if (seen.has(uniqueKey)) return;
      seen.add(uniqueKey);
      entries.push({
        transaction,
        memberId: member.id,
        memberName: member.name,
      });
    });
  });

  return entries.sort(
    (a, b) =>
      new Date(b.transaction.date).getTime() -
      new Date(a.transaction.date).getTime(),
  );
}

export function matchesHistorySearch(
  entry: GlobalTransactionEntry,
  rawQuery: string,
  categories: CategoryItem[],
): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;

  const { transaction, memberName } = entry;
  if (transaction.description.toLowerCase().includes(query)) return true;
  if (memberName.toLowerCase().includes(query)) return true;

  const resolvedCategory = resolveTransactionCategory(transaction, categories);
  if (resolvedCategory?.label.toLowerCase().includes(query)) return true;

  const formattedCurrency = formatCurrency(transaction.amount).toLowerCase();
  if (formattedCurrency.includes(query)) return true;

  const normalizedQuery = query.replace(/[₹,\s]/g, "");
  if (normalizedQuery) {
    const rawAmount = String(transaction.amount);
    const plainFormatted = formattedCurrency.replace(/[₹,\s]/g, "");
    if (
      rawAmount.includes(normalizedQuery) ||
      plainFormatted.includes(normalizedQuery)
    ) {
      return true;
    }
  }

  return false;
}

export function filterBookTransactions(
  entries: GlobalTransactionEntry[],
  options: HistoryFilterOptions,
): GlobalTransactionEntry[] {
  const fromDate = options.fromDate?.trim() || "";
  const toDate = options.toDate?.trim() || "";
  const minMinor =
    options.minAmount !== undefined &&
    options.minAmount !== null &&
    Number.isFinite(options.minAmount)
      ? toMinorUnits(roundMoney(options.minAmount))
      : null;
  const maxMinor =
    options.maxAmount !== undefined &&
    options.maxAmount !== null &&
    Number.isFinite(options.maxAmount)
      ? toMinorUnits(roundMoney(options.maxAmount))
      : null;

  return entries.filter((entry) => {
    const { transaction, memberId } = entry;

    if (
      options.month !== "all" &&
      getTransactionMonthKey(transaction.date) !== options.month
    ) {
      return false;
    }

    if (options.type !== "all" && transaction.type !== options.type) {
      return false;
    }

    if (options.memberId !== "all" && memberId !== options.memberId) {
      return false;
    }

    if (
      options.categoryId !== "all" &&
      transaction.category !== options.categoryId
    ) {
      return false;
    }

    if (fromDate || toDate) {
      const txnDateKey = toDateInputValue(transaction.date);
      if (!txnDateKey) return false;
      if (fromDate && txnDateKey < fromDate) return false;
      if (toDate && txnDateKey > toDate) return false;
    }

    if (minMinor !== null || maxMinor !== null) {
      const txnMinor = toMinorUnits(roundMoney(transaction.amount));
      if (minMinor !== null && txnMinor < minMinor) return false;
      if (maxMinor !== null && txnMinor > maxMinor) return false;
    }

    return matchesHistorySearch(entry, options.search, options.categories);
  });
}

export function formatHistoryGroupDate(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const diffDays = Math.round(
    (todayStart - date.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function groupTransactionsByDate(
  entries: GlobalTransactionEntry[],
): TransactionDateGroup[] {
  const groups = new Map<string, GlobalTransactionEntry[]>();

  entries.forEach((entry) => {
    const dateKey = toDateInputValue(entry.transaction.date) || "unknown";
    const list = groups.get(dateKey);
    if (list) {
      list.push(entry);
    } else {
      groups.set(dateKey, [entry]);
    }
  });

  return Array.from(groups.entries()).map(([dateKey, groupEntries]) => ({
    dateKey,
    label: formatHistoryGroupDate(dateKey),
    entries: groupEntries,
  }));
}
