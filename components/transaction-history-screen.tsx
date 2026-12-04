"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  CalendarRange,
  ChevronDown,
  Receipt,
  Search,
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
  resolveTransactionCategory,
} from "@/lib/store";
import {
  TransactionTypeFilter,
  collectBookTransactions,
  filterBookTransactions,
  groupTransactionsByDate,
} from "@/lib/history";
import { MonthFilterSheet } from "@/components/month-filter-sheet";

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
  const [showMonthFilter, setShowMonthFilter] = useState(false);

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

  const filteredEntries = useMemo(
    () =>
      filterBookTransactions(allEntries, {
        month: selectedMonth,
        type: typeFilter,
        memberId: memberFilter,
        categoryId: categoryFilter,
        search,
        categories,
      }),
    [
      allEntries,
      categories,
      categoryFilter,
      memberFilter,
      search,
      selectedMonth,
      typeFilter,
    ],
  );

  const groupedEntries = useMemo(
    () => groupTransactionsByDate(filteredEntries),
    [filteredEntries],
  );

  const hasActiveFilters =
    selectedMonth !== "all" ||
    typeFilter !== "all" ||
    memberFilter !== "all" ||
    categoryFilter !== "all";

  const clearFilters = () => {
    setSelectedMonth("all");
    setTypeFilter("all");
    setMemberFilter("all");
    setCategoryFilter("all");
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
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: "All" },
                { id: "lena", label: "Lena" },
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
                        ? "border-success/40 bg-success/15 text-success"
                        : option.id === "dena"
                          ? "border-danger/40 bg-danger/15 text-danger"
                          : "border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-sky-400"
                      : "border-border bg-card/70 text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}

            <div className="relative">
              <select
                aria-label="Filter by member"
                value={memberFilter}
                onChange={(e) => setMemberFilter(e.target.value)}
                className={`appearance-none rounded-xl border py-1.5 pr-8 pl-3 text-xs font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-indigo-500/40 ${
                  memberFilter !== "all"
                    ? "border-indigo-500/40 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                    : "border-border bg-card/70 text-foreground"
                }`}
              >
                <option value="all">All Members</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            </div>

            <div className="relative">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className={`appearance-none rounded-xl border py-1.5 pr-8 pl-3 text-xs font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-amber-500/40 ${
                  categoryFilter !== "all"
                    ? "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "border-border bg-card/70 text-foreground"
                }`}
              >
                <option value="all">All Categories</option>
                {availableCategoryOptions.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            </div>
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
                        className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                          onSelectMember ? "cursor-pointer active:bg-muted/50" : ""
                        } ${
                          isCleared
                            ? "border-success/20 bg-success/5"
                            : "border-border bg-card"
                        }`}
                      >
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm ${
                            cat
                              ? cat.color
                              : isLena
                                ? "bg-success/10 text-success"
                                : "bg-danger/10 text-danger"
                          }`}
                        >
                          {cat ? (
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
                              className={`truncate text-sm font-medium ${
                                isCleared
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
                            className={`font-mono text-sm font-bold tabular-nums ${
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
    </div>
  );
}
