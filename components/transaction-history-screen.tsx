"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  IndianRupee,
  Receipt,
  Search,
  Tag,
  Users,
  X,
} from "lucide-react";
import {
  Book,
  CategoryItem,
  Member,
  formatCurrency,
  formatTransactionMonth,
  getTransactionMonthKey,
  isTransactionCleared,
  parseMoneyInput,
  resolveTransactionCategory,
} from "@/lib/store";
import {
  TransactionTypeFilter,
  collectBookTransactions,
  filterBookTransactions,
  groupTransactionsByDate,
} from "@/lib/history";
import { Avatar } from "@/components/avatar";
import { MonthFilterSheet } from "@/components/month-filter-sheet";
import { HistoryFilterPickerSheet } from "@/components/history-filter-picker-sheet";
import { HistoryRangeFilterSheet } from "@/components/history-range-filter-sheet";

interface TransactionHistoryScreenProps {
  activeBook: Book;
  categories: CategoryItem[];
  onBack: () => void;
  onSelectMember?: (member: Member) => void;
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatShortDate(dateKey: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey;
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const currentYear = new Date().getFullYear();
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    ...(year !== currentYear ? { year: "2-digit" } : {}),
  });
}

export function TransactionHistoryScreen({
  activeBook,
  categories,
  onBack,
  onSelectMember,
}: TransactionHistoryScreenProps) {
  const [search, setSearch] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [typeFilter, setTypeFilter] = useState<TransactionTypeFilter>("all");
  const [memberFilter, setMemberFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [minAmountStr, setMinAmountStr] = useState("");
  const [maxAmountStr, setMaxAmountStr] = useState("");
  const [showMonthFilter, setShowMonthFilter] = useState(false);
  const [pickerMode, setPickerMode] = useState<"member" | "category" | null>(
    null,
  );
  const [rangeFilterMode, setRangeFilterMode] = useState<
    "date" | "amount" | null
  >(null);

  const members = activeBook.members;
  const memberLookup = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members],
  );

  const allEntries = useMemo(
    () => collectBookTransactions(members),
    [members],
  );

  const monthOptions = useMemo(() => {
    const counts = new Map<string, number>();

    allEntries.forEach(({ transaction }) => {
      const key = getTransactionMonthKey(transaction.date);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });

    return Array.from(counts.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([key, count]) => ({
        key,
        label: formatTransactionMonth(key),
        count,
      }));
  }, [allEntries]);

  useEffect(() => {
    if (selectedMonth === "all") return;
    if (!monthOptions.some((option) => option.key === selectedMonth)) {
      setSelectedMonth("all");
    }
  }, [monthOptions, selectedMonth]);

  useEffect(() => {
    if (memberFilter === "all") return;
    if (!memberLookup.has(memberFilter)) {
      setMemberFilter("all");
    }
  }, [memberFilter, memberLookup]);

  const availableCategoryOptions = useMemo(() => {
    const map = new Map<string, CategoryItem>();
    categories.forEach((c) => map.set(c.id, c));
    allEntries.forEach(({ transaction }) => {
      if (transaction.category && !map.has(transaction.category)) {
        const resolved = resolveTransactionCategory(transaction, categories);
        if (resolved) map.set(resolved.id, resolved);
      }
    });
    return Array.from(map.values());
  }, [allEntries, categories]);

  const { memberCounts, categoryCounts } = useMemo(() => {
    const mCounts = new Map<string, number>();
    const cCounts = new Map<string, number>();

    allEntries.forEach(({ memberId, transaction }) => {
      mCounts.set(memberId, (mCounts.get(memberId) ?? 0) + 1);
      if (transaction.category) {
        cCounts.set(
          transaction.category,
          (cCounts.get(transaction.category) ?? 0) + 1,
        );
      }
    });

    return { memberCounts: mCounts, categoryCounts: cCounts };
  }, [allEntries]);

  const parsedMinAmount = minAmountStr.trim()
    ? parseMoneyInput(minAmountStr)
    : null;
  const parsedMaxAmount = maxAmountStr.trim()
    ? parseMoneyInput(maxAmountStr)
    : null;

  const filteredEntries = useMemo(
    () =>
      filterBookTransactions(allEntries, {
        month: selectedMonth,
        type: typeFilter,
        memberId: memberFilter,
        categoryId: categoryFilter,
        fromDate,
        toDate,
        minAmount: parsedMinAmount,
        maxAmount: parsedMaxAmount,
        search,
        categories,
      }),
    [
      allEntries,
      categories,
      categoryFilter,
      fromDate,
      memberFilter,
      parsedMaxAmount,
      parsedMinAmount,
      search,
      selectedMonth,
      toDate,
      typeFilter,
    ],
  );

  const groupedEntries = useMemo(
    () => groupTransactionsByDate(filteredEntries),
    [filteredEntries],
  );

  const selectedMember =
    memberFilter !== "all" ? memberLookup.get(memberFilter) : undefined;
  const selectedCategory =
    categoryFilter !== "all"
      ? availableCategoryOptions.find((c) => c.id === categoryFilter)
      : undefined;

  const hasDateFilter = Boolean(fromDate || toDate);
  const hasAmountFilter = Boolean(minAmountStr.trim() || maxAmountStr.trim());
  const dateFilterLabel =
    fromDate && toDate
      ? `${formatShortDate(fromDate)} – ${formatShortDate(toDate)}`
      : fromDate
        ? `From ${formatShortDate(fromDate)}`
        : toDate
          ? `To ${formatShortDate(toDate)}`
          : "Date";

  const amountFilterLabel =
    parsedMinAmount !== null && parsedMaxAmount !== null
      ? `${formatCurrency(parsedMinAmount)} – ${formatCurrency(parsedMaxAmount)}`
      : parsedMinAmount !== null
        ? `Min ${formatCurrency(parsedMinAmount)}`
        : parsedMaxAmount !== null
          ? `Max ${formatCurrency(parsedMaxAmount)}`
          : "Amount";

  const hasActiveFilters =
    selectedMonth !== "all" ||
    typeFilter !== "all" ||
    memberFilter !== "all" ||
    categoryFilter !== "all" ||
    hasDateFilter ||
    hasAmountFilter ||
    Boolean(search.trim());

  const clearFilters = () => {
    setSearch("");
    setSelectedMonth("all");
    setTypeFilter("all");
    setMemberFilter("all");
    setCategoryFilter("all");
    setFromDate("");
    setToDate("");
    setMinAmountStr("");
    setMaxAmountStr("");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header + Search + Compact Filters */}
      <header className="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur-md safe-top">
        <div className="space-y-3 px-4 pt-3.5 pb-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="rounded-xl border border-border/60 bg-card/80 p-2 text-foreground transition-colors hover:bg-muted active:scale-95"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-semibold text-foreground">
                  Transaction History
                </h1>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="truncate font-medium text-sky-600 dark:text-sky-400">
                    {activeBook.name}
                  </span>
                  <span>·</span>
                  <span className="shrink-0">
                    {filteredEntries.length} transaction
                    {filteredEntries.length === 1 ? "" : "s"}
                  </span>
                </div>
              </div>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="shrink-0 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-500/15 dark:text-rose-400"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Universal Search */}
          <div className="relative group">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-sky-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search description, member, category, ₹amount..."
              className="w-full rounded-xl border border-border/70 bg-muted/45 py-2.5 pr-9 pl-9 text-xs font-medium text-foreground placeholder:text-muted-foreground/65 transition-all focus:border-sky-500/40 focus:bg-muted focus:outline-none focus:ring-2 focus:ring-sky-500/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-background/60 hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Compact Filter Controls */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "lena", label: "Diye The" },
                  { id: "dena", label: "Liye The" },
                ] as const
              ).map((option) => {
                const active = typeFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setTypeFilter(option.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? option.id === "lena"
                          ? "border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300"
                          : option.id === "dena"
                            ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                            : "border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300"
                        : option.id === "lena"
                          ? "border-border/80 bg-card/80 text-rose-700/85 hover:bg-muted/60 dark:text-rose-300/85"
                          : option.id === "dena"
                            ? "border-border/80 bg-card/80 text-emerald-700/85 hover:bg-muted/60 dark:text-emerald-300/85"
                            : "border-border/80 bg-card/80 text-sky-700/85 hover:bg-muted/60 dark:text-sky-300/85"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}

              {/* Member Picker Trigger */}
              <button
                type="button"
                onClick={() => setPickerMode("member")}
                aria-label="Filter by member"
                className={`inline-flex max-w-[170px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  selectedMember
                    ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                    : "border-border/80 bg-card/80 text-foreground hover:bg-muted/60"
                }`}
              >
                {selectedMember ? (
                  <Avatar
                    name={selectedMember.name}
                    avatar={selectedMember.avatar}
                    size="xs"
                    className="h-4 w-4 shrink-0 border-0"
                  />
                ) : (
                  <Users className="h-3.5 w-3.5 shrink-0 text-emerald-600/85 dark:text-emerald-400/85" />
                )}
                <span className="truncate">
                  {selectedMember ? selectedMember.name : "All Members"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
              </button>

              {/* Category Picker Trigger */}
              <button
                type="button"
                onClick={() => setPickerMode("category")}
                aria-label="Filter by category"
                className={`inline-flex max-w-[170px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory
                    ? "border-purple-500/35 bg-purple-500/12 text-purple-700 dark:text-purple-300"
                    : "border-border/80 bg-card/80 text-foreground hover:bg-muted/60"
                }`}
              >
                {selectedCategory ? (
                  selectedCategory.icon ? (
                    <span className="shrink-0 text-xs leading-none">
                      {selectedCategory.icon}
                    </span>
                  ) : (
                    <Tag className="h-3.5 w-3.5 shrink-0 text-purple-600/85 dark:text-purple-400/85" />
                  )
                ) : (
                  <Tag className="h-3.5 w-3.5 shrink-0 text-purple-600/85 dark:text-purple-400/85" />
                )}
                <span className="truncate">
                  {selectedCategory ? selectedCategory.label : "All Categories"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
              </button>

              {/* Date Range Trigger */}
              <button
                type="button"
                onClick={() => setRangeFilterMode("date")}
                aria-label="Filter by date range"
                className={`inline-flex max-w-[190px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  hasDateFilter
                    ? "border-blue-500/35 bg-blue-500/12 text-blue-700 dark:text-blue-300"
                    : "border-border/80 bg-card/80 text-foreground hover:bg-muted/60"
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5 shrink-0 text-blue-600/85 dark:text-blue-400/85" />
                <span className="truncate">{dateFilterLabel}</span>
              </button>

              {/* Amount Range Trigger */}
              <button
                type="button"
                onClick={() => setRangeFilterMode("amount")}
                aria-label="Filter by amount range"
                className={`inline-flex max-w-[190px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  hasAmountFilter
                    ? "border-cyan-500/35 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300"
                    : "border-border/80 bg-card/80 text-foreground hover:bg-muted/60"
                }`}
              >
                <IndianRupee className="h-3.5 w-3.5 shrink-0 text-cyan-600/85 dark:text-cyan-400/85" />
                <span className="truncate">{amountFilterLabel}</span>
              </button>
            </div>

            {/* Active Secondary Filter Chips */}
            {(selectedMonth !== "all" ||
              selectedMember ||
              selectedCategory ||
              hasDateFilter ||
              hasAmountFilter) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedMonth !== "all" && (
                  <button
                    type="button"
                    onClick={() => setSelectedMonth("all")}
                    className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300"
                  >
                    <span>{formatTransactionMonth(selectedMonth)}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {selectedMember && (
                  <button
                    type="button"
                    onClick={() => setMemberFilter("all")}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    <span>{selectedMember.name}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {selectedCategory && (
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("all")}
                    className="inline-flex items-center gap-1 rounded-full border border-purple-500/35 bg-purple-500/12 px-2.5 py-0.5 text-[11px] font-medium text-purple-700 dark:text-purple-300"
                  >
                    <span>
                      {selectedCategory.icon
                        ? `${selectedCategory.icon} ${selectedCategory.label}`
                        : selectedCategory.label}
                    </span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {hasDateFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setFromDate("");
                      setToDate("");
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-300"
                  >
                    <span>{dateFilterLabel}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {hasAmountFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setMinAmountStr("");
                      setMaxAmountStr("");
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-700 dark:text-cyan-300"
                  >
                    <span>{amountFilterLabel}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Date-Grouped Transactions */}
      <main className="flex-1 px-4 py-3 pb-20">
        {allEntries.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
              <Receipt className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="mb-1 text-sm font-medium">No transactions yet</p>
            <p className="text-xs text-muted-foreground">
              Add a Payment or Expense from the Dashboard
            </p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
              <CalendarRange className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="mb-1 text-sm font-medium">No matching transactions</p>
            <p className="text-xs text-muted-foreground">
              Try adjusting your search or filter selections.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-xl border border-border bg-muted/60 px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {groupedEntries.map((group) => (
              <section key={group.dateKey} className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                    <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {group.label}
                    </h2>
                  </div>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {group.entries.length}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {group.entries.map(({ transaction, memberId, memberName }) => {
                    const cat = resolveTransactionCategory(
                      transaction,
                      categories,
                    );
                    const isCleared = isTransactionCleared(transaction);
                    const isLena = transaction.type === "lena";
                    const memberObj = memberLookup.get(memberId);

                    return (
                      <div
                        key={`${memberId}:${transaction.id}`}
                        onClick={() => {
                          if (onSelectMember && memberObj) {
                            onSelectMember(memberObj);
                          }
                        }}
                        className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${onSelectMember ? "cursor-pointer active:bg-muted/50" : ""
                          } ${isCleared
                            ? "border-success/20 bg-success/5"
                            : "border-border bg-card"
                          }`}
                      >
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm ${cat
                              ? cat.color
                              : isLena
                                ? "bg-success/10 text-success"
                                : "bg-danger/10 text-danger"
                            }`}
                        >
                          {cat?.icon ? (
                            cat.icon
                          ) : isLena ? (
                            <ArrowDownLeft className="h-4 w-4 text-success" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4 text-danger" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p
                              className={`truncate text-sm font-medium ${isCleared
                                  ? "text-muted-foreground line-through"
                                  : "text-foreground"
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
                                className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] ${cat.color}`}
                              >
                                {cat.label}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="truncate font-medium">
                              {memberName}
                            </span>
                            <span className="shrink-0 text-[10px]">
                              · {formatTime(transaction.date)}
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <p
                            className={`font-mono text-sm font-bold tabular-nums ${isCleared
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
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      {allEntries.length > 0 && (
        <button
          type="button"
          onClick={() => setShowMonthFilter(true)}
          className="fixed right-4 z-20 inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-popover/95 px-4 py-3 text-sm font-semibold text-foreground shadow-[0_18px_40px_-24px_rgba(15,23,42,0.55)] backdrop-blur transition-colors hover:border-sky-500/50 active:scale-95"
          style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 1rem)" }}
        >
          <CalendarRange className="h-4 w-4 text-sky-500 dark:text-sky-400" />
          <span>
            {selectedMonth === "all"
              ? "All Months"
              : formatTransactionMonth(selectedMonth)}
          </span>
        </button>
      )}

      <MonthFilterSheet
        isOpen={showMonthFilter}
        title="History Filter"
        selectedKey={selectedMonth}
        totalCount={allEntries.length}
        options={monthOptions}
        onSelect={setSelectedMonth}
        onClose={() => setShowMonthFilter(false)}
      />

      <HistoryFilterPickerSheet
        isOpen={pickerMode !== null}
        mode={pickerMode}
        members={members}
        categories={availableCategoryOptions}
        memberCounts={memberCounts}
        categoryCounts={categoryCounts}
        totalCount={allEntries.length}
        selectedMemberId={memberFilter}
        selectedCategoryId={categoryFilter}
        onSelectMember={setMemberFilter}
        onSelectCategory={setCategoryFilter}
        onClose={() => setPickerMode(null)}
      />

      <HistoryRangeFilterSheet
        isOpen={rangeFilterMode !== null}
        mode={rangeFilterMode}
        fromDate={fromDate}
        toDate={toDate}
        minAmountStr={minAmountStr}
        maxAmountStr={maxAmountStr}
        onApplyDate={(nextFromDate, nextToDate) => {
          setFromDate(nextFromDate);
          setToDate(nextToDate);
        }}
        onApplyAmount={(nextMinStr, nextMaxStr) => {
          setMinAmountStr(nextMinStr);
          setMaxAmountStr(nextMaxStr);
        }}
        onClose={() => setRangeFilterMode(null)}
      />
    </div>
  );
}
