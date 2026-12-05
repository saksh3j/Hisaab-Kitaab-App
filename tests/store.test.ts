import { afterEach, describe, expect, it } from "vitest";
import {
  AppState,
  STORAGE_KEY,
  addCustomCategory,
  applyDateInputValue,
  calculateBalance,
  calculateTransactionSummary,
  clearAllAppData,
  clearMemberTransactions,
  createBackup,
  deleteCategory,
  deleteCustomCategory,
  formatDate,
  getAllCategories,
  getFirstName,
  migrateState,
  moveMemberTransaction,
  parseBackup,
  parseBackupWithPreferences,
  resolveTransactionCategory,
  saveState,
  toDateInputValue,
  updateMemberTransaction,
} from "../lib/store";
import {
  AVATAR_BG_COLORS,
  AVATAR_PRESETS,
  getDefaultAvatarForName,
  getNiceAvatarConfig,
} from "../lib/avatar";
import {
  collectBookTransactions,
  filterBookTransactions,
  groupTransactionsByDate,
  isValidAmountRange,
  isValidDateRange,
} from "../lib/history";
import {
  formatStorageSize,
  getAppDataStats,
  getBackupFileName,
  getStoredDataSizeBytes,
} from "../lib/backup";

const originalWindow = globalThis.window;
const originalStorage = globalThis.localStorage;

afterEach(() => {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: originalWindow,
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: originalStorage,
  });
});

const state: AppState = {
  activeBookId: "book-1",
  books: [
    {
      id: "book-1",
      name: "Trip",
      createdAt: "2026-01-01T00:00:00.000Z",
      members: [
        {
          id: "member-1",
          name: "Aman",
          transactions: [
            { id: "1", type: "lena", amount: 100.25, description: "Taxi", date: "2026-01-01" },
            { id: "2", type: "dena", amount: 25.1, description: "Food", date: "2026-01-02" },
            { id: "3", type: "lena", amount: 50, description: "Old", date: "2026-01-03", clearedAt: "2026-01-04" },
          ],
        },
      ],
    },
  ],
};

describe("ledger calculations", () => {
  it("calculates decimal balances without including cleared entries", () => {
    const member = state.books[0].members[0];
    expect(calculateBalance(member)).toBe(75.15);
    expect(calculateTransactionSummary(member.transactions)).toEqual({
      totalLena: 100.25,
      totalDena: 25.1,
      balance: 75.15,
      activeCount: 2,
      clearedCount: 1,
    });
  });
});

describe("migration and backups", () => {
  it("migrates the legacy root members shape", () => {
    const migrated = migrateState({ members: state.books[0].members });
    expect(migrated?.activeBookId).toBe("default");
    expect(migrated?.books[0].members).toHaveLength(1);
  });

  it("exports and restores a valid backup", () => {
    expect(parseBackup(createBackup(state))).toEqual(state);
  });

  it("rejects malformed backup data and repairs a missing active book", () => {
    expect(parseBackup("not json")).toBeNull();
    const restored = migrateState({ ...state, activeBookId: "missing" });
    expect(restored?.activeBookId).toBe("book-1");
  });

  it("reports a full local storage failure instead of claiming the state saved", () => {
    Object.defineProperty(globalThis, "window", { configurable: true, value: {} });
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: () => null,
        setItem: () => {
          throw new DOMException("Storage full", "QuotaExceededError");
        },
      },
    });

    expect(saveState(state)).toEqual({ ok: false, error: "storage-full" });
  });
});

describe("transaction editing and clear all", () => {
  const multiMemberState: AppState = {
    activeBookId: "book-1",
    books: [
      {
        id: "book-1",
        name: "Trip",
        createdAt: "2026-01-01T00:00:00.000Z",
        members: [
          {
            id: "member-1",
            name: "Aman",
            transactions: [
              {
                id: "txn-1",
                type: "lena",
                amount: 100,
                description: "Cab",
                date: "2026-03-10T08:15:30.000Z",
                category: "travel",
              },
              {
                id: "txn-2",
                type: "dena",
                amount: 40,
                description: "Snacks",
                date: "2026-03-11T09:00:00.000Z",
                clearedAt: "2026-03-12T10:00:00.000Z",
              },
            ],
          },
          {
            id: "member-2",
            name: "Riya",
            transactions: [
              {
                id: "txn-3",
                type: "lena",
                amount: 250,
                description: "Hotel",
                date: "2026-03-09T12:00:00.000Z",
              },
            ],
          },
        ],
      },
      {
        id: "book-2",
        name: "Home",
        createdAt: "2026-01-01T00:00:00.000Z",
        members: [
          {
            id: "member-1",
            name: "Aman",
            transactions: [
              {
                id: "txn-99",
                type: "lena",
                amount: 500,
                description: "Rent",
                date: "2026-03-01T12:00:00.000Z",
              },
            ],
          },
        ],
      },
    ],
  };

  it("preserves original timestamp when date input is unchanged during edit", () => {
    const originalIso = "2026-03-10T08:15:30.000Z";
    const dateInput = toDateInputValue(originalIso);
    expect(applyDateInputValue(originalIso, dateInput)).toBe(originalIso);

    const updated = updateMemberTransaction(multiMemberState, "member-1", "txn-1", {
      type: "lena",
      description: "  Airport Cab  ",
      amount: 175.5,
      date: applyDateInputValue(originalIso, dateInput),
      category: "travel",
    });

    expect(updated).not.toBeNull();
    const updatedTxn = updated!.books[0].members[0].transactions[0];
    expect(updatedTxn).toEqual({
      id: "txn-1",
      type: "lena",
      amount: 175.5,
      description: "Airport Cab",
      date: originalIso,
      category: "travel",
    });
    expect(calculateBalance(updated!.books[0].members[0])).toBe(175.5);
    expect(updated!.books[0].members[1].transactions).toHaveLength(1);
    expect(updated!.books[1].members[0].transactions).toHaveLength(1);
  });

  it("converts Give/Receive type, updates category, and recalculates summary", () => {
    const originalIso = "2026-03-10T08:15:30.000Z";
    const updated = updateMemberTransaction(multiMemberState, "member-1", "txn-1", {
      type: "dena",
      description: "Cab Refund",
      amount: 120,
      date: originalIso,
      category: "food",
    });

    expect(updated).not.toBeNull();
    const member = updated!.books[0].members[0];
    expect(member.transactions[0].type).toBe("dena");
    expect(member.transactions[0].category).toBe("food");
    expect(calculateTransactionSummary(member.transactions)).toEqual({
      totalLena: 0,
      totalDena: 120,
      balance: -120,
      activeCount: 1,
      clearedCount: 1,
    });
  });

  it("updates date when explicitly changed and keeps other metadata intact", () => {
    const originalIso = "2026-03-10T08:15:30.000Z";
    const nextDate = applyDateInputValue(originalIso, "2026-02-15");
    expect(nextDate).not.toBe(originalIso);
    expect(toDateInputValue(nextDate)).toBe("2026-02-15");

    const updated = updateMemberTransaction(multiMemberState, "member-1", "txn-2", {
      type: "lena",
      description: "Dinner",
      amount: 60,
      date: nextDate,
      category: undefined,
    });

    const updatedTxn = updated!.books[0].members[0].transactions[1];
    expect(updatedTxn.type).toBe("lena");
    expect(updatedTxn.description).toBe("Dinner");
    expect(updatedTxn.amount).toBe(60);
    expect(updatedTxn.date).toBe(nextDate);
    expect(updatedTxn.category).toBeUndefined();
    expect(updatedTxn.clearedAt).toBe("2026-03-12T10:00:00.000Z");
  });

  it("rejects invalid transaction edits", () => {
    expect(
      updateMemberTransaction(multiMemberState, "member-1", "txn-1", {
        type: "lena",
        description: "   ",
        amount: 50,
        date: "2026-03-10",
      }),
    ).toBeNull();
    expect(
      updateMemberTransaction(multiMemberState, "member-1", "txn-1", {
        type: "lena",
        description: "Cab",
        amount: 0,
        date: "2026-03-10",
      }),
    ).toBeNull();
    expect(
      updateMemberTransaction(multiMemberState, "member-1", "missing-id", {
        type: "lena",
        description: "Cab",
        amount: 50,
        date: "2026-03-10",
      }),
    ).toBeNull();
  });

  it("clears all transactions only for the targeted member in the active book", () => {
    const cleared = clearMemberTransactions(multiMemberState, "member-1");
    expect(cleared).not.toBeNull();
    expect(cleared!.books[0].members[0].transactions).toEqual([]);
    expect(calculateBalance(cleared!.books[0].members[0])).toBe(0);
    expect(cleared!.books[0].members[1].transactions).toHaveLength(1);
    expect(cleared!.books[1].members[0].transactions).toHaveLength(1);
    expect(clearMemberTransactions(cleared!, "member-1")).toBeNull();
  });

  it("formats calendar days accurately across Today and Yesterday", () => {
    const now = new Date();
    const todayIso = now.toISOString();
    const yesterday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 1,
      23,
      59,
      0,
    );
    expect(formatDate(todayIso)).toBe("Today");
    expect(formatDate(yesterday.toISOString())).toBe("Yesterday");
  });

  it("moves a transaction atomically between members while preserving ID, date, and category", () => {
    const moved = moveMemberTransaction(
      multiMemberState,
      "member-1",
      "member-2",
      "txn-1",
    );

    expect(moved).not.toBeNull();
    const sourceMember = moved!.books[0].members[0];
    const destMember = moved!.books[0].members[1];

    expect(sourceMember.transactions.map((t) => t.id)).toEqual(["txn-2"]);
    expect(calculateBalance(sourceMember)).toBe(0);

    expect(destMember.transactions).toHaveLength(2);
    const movedTxn = destMember.transactions.find((t) => t.id === "txn-1");
    expect(movedTxn).toEqual({
      id: "txn-1",
      type: "lena",
      amount: 100,
      description: "Cab",
      date: "2026-03-10T08:15:30.000Z",
      category: "travel",
    });
    expect(calculateBalance(destMember)).toBe(350);
    expect(moved!.books[1].members[0].transactions).toHaveLength(1);
  });

  it("rejects invalid transaction moves without mutating state", () => {
    expect(
      moveMemberTransaction(multiMemberState, "member-1", "member-1", "txn-1"),
    ).toBeNull();
    expect(
      moveMemberTransaction(multiMemberState, "member-1", "missing", "txn-1"),
    ).toBeNull();
    expect(
      moveMemberTransaction(multiMemberState, "member-1", "member-2", "missing"),
    ).toBeNull();
  });
});

describe("settings storage, backup validation, and clear all data", () => {
  it("calculates app data stats and formats storage sizes", () => {
    expect(getAppDataStats(state)).toEqual({
      booksCount: 1,
      membersCount: 1,
      transactionsCount: 3,
    });
    expect(formatStorageSize(0)).toBe("0 B");
    expect(formatStorageSize(512)).toBe("512 B");
    expect(formatStorageSize(1536)).toBe("1.5 KB");
    expect(formatStorageSize(1024 * 1024 * 2.4)).toBe("2.40 MB");
    expect(getStoredDataSizeBytes(state)).toBeGreaterThan(100);
  });

  it("exports structured v2 backups with theme preference and validates strictly on restore", () => {
    const serialized = createBackup(state, { theme: "dark" });
    const parsedJson = JSON.parse(serialized);
    expect(parsedJson.app).toBe("Hisaab Kitaab");
    expect(parsedJson.formatVersion).toBe(2);
    expect(parsedJson.data).toEqual(state);
    expect(parsedJson.preferences).toEqual({ theme: "dark" });

    const restored = parseBackupWithPreferences(serialized);
    expect(restored).toEqual({ state, preferences: { theme: "dark" } });
    expect(getBackupFileName(new Date(2026, 11, 4))).toBe(
      "Hisaab-Kitaab-Backup-2026-12-04.json",
    );
  });

  it("rejects backups from wrong app, unsupported versions, or malformed records", () => {
    expect(
      parseBackupWithPreferences(
        JSON.stringify({ app: "Other App", formatVersion: 2, data: state }),
      ),
    ).toBeNull();
    expect(
      parseBackupWithPreferences(
        JSON.stringify({ app: "Hisaab Kitaab", formatVersion: 99, data: state }),
      ),
    ).toBeNull();

    const corruptBackup = JSON.stringify({
      app: "Hisaab Kitaab",
      formatVersion: 2,
      data: {
        activeBookId: "b1",
        books: [{ id: "b1", name: "Main", members: [{ id: "m1" }] }],
      },
    });
    expect(parseBackup(corruptBackup)).toBeNull();
  });

  it("clears only app storage key and preserves unrelated localStorage entries", () => {
    const store = new Map<string, string>([
      [STORAGE_KEY, JSON.stringify(state)],
      ["hk-theme", "dark"],
    ]);

    Object.defineProperty(globalThis, "window", { configurable: true, value: {} });
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
        removeItem: (key: string) => store.delete(key),
      },
    });

    const resetState = clearAllAppData();
    expect(store.has(STORAGE_KEY)).toBe(false);
    expect(store.get("hk-theme")).toBe("dark");
    expect(resetState.books).toHaveLength(1);
    expect(resetState.books[0].members).toEqual([]);
    expect(resetState.userName).toBeUndefined();
  });
});

describe("avatars and custom categories", () => {
  it("resolves default and preset avatars locally and preserves them in backups", () => {
    expect(AVATAR_PRESETS).toHaveLength(39);
    expect(AVATAR_BG_COLORS.length).toBeGreaterThanOrEqual(5);

    const uniqueSignatures = new Set(
      AVATAR_PRESETS.map((presetId) =>
        JSON.stringify(getNiceAvatarConfig(presetId, AVATAR_BG_COLORS[0].hex)),
      ),
    );
    expect(uniqueSignatures.size).toBe(39);

    const defaultAvatar = getDefaultAvatarForName("Aman");
    expect(defaultAvatar.kind).toBe("preset");
    const niceConfig = getNiceAvatarConfig(
      defaultAvatar.presetId,
      defaultAvatar.bgColor,
    );
    expect(niceConfig.bgColor).toBe(defaultAvatar.bgColor);
    expect(["man", "woman"]).toContain(niceConfig.sex);

    const stateWithAvatars: AppState = {
      ...state,
      userName: "Saksham",
      userAvatar: {
        kind: "preset",
        presetId: "Aarav",
        bgColor: AVATAR_BG_COLORS[0].hex,
      },
      books: [
        {
          ...state.books[0],
          members: [
            {
              ...state.books[0].members[0],
              avatar: { kind: "upload", dataUrl: "data:image/webp;base64,AAAA" },
            },
          ],
        },
      ],
    };

    const restored = parseBackup(createBackup(stateWithAvatars));
    expect(restored?.userAvatar).toEqual(stateWithAvatars.userAvatar);
    expect(restored?.books[0].members[0].avatar).toEqual(
      stateWithAvatars.books[0].members[0].avatar,
    );

    expect(getFirstName("Saksham Jain")).toBe("Saksham");
    expect(getFirstName("  Priya   Sharma ")).toBe("Priya");
    expect(getFirstName("")).toBe("there");
    expect(getFirstName(undefined)).toBe("there");
  });

  it("adds and deletes custom and default categories while protecting Other, emojis, and historical labels", () => {
    expect(addCustomCategory(state, "   ").ok).toBe(false);
    expect(addCustomCategory(state, "FOOD").ok).toBe(false);

    const added = addCustomCategory(state, "Gym", "🏋️");
    expect(added.ok).toBe(true);
    if (!added.ok) return;
    expect(added.category.icon).toBe("🏋️");

    // Supports multi-code-point ZWJ emojis and optional/blank emoji input
    const multiCodePoint = addCustomCategory(added.state, "Family", "👨‍👩‍👧‍👦");
    expect(multiCodePoint.ok).toBe(true);
    if (!multiCodePoint.ok) return;
    expect(multiCodePoint.category.icon).toBe("👨‍👩‍👧‍👦");

    const optionalEmpty = addCustomCategory(multiCodePoint.state, "Misc", "");
    expect(optionalEmpty.ok).toBe(true);
    if (!optionalEmpty.ok) return;
    expect(optionalEmpty.category.icon).toBe("");

    expect(addCustomCategory(added.state, "gym").ok).toBe(false);
    expect(
      getAllCategories(optionalEmpty.state).some(
        (c) => c.label === "Family" && c.icon === "👨‍👩‍👧‍👦",
      ),
    ).toBe(true);
    expect(
      getAllCategories(added.state).some(
        (c) => c.label === "Gym" && c.icon === "🏋️",
      ),
    ).toBe(true);

    const withHistoryTxn: AppState = {
      ...added.state,
      books: [
        {
          ...added.state.books[0],
          members: [
            {
              ...added.state.books[0].members[0],
              transactions: [
                ...added.state.books[0].members[0].transactions,
                {
                  id: "txn-gym",
                  type: "lena",
                  amount: 500,
                  description: "Monthly pass",
                  date: "2026-04-01T10:00:00.000Z",
                  category: added.category.id,
                  categoryLabel: added.category.label,
                  categoryIcon: added.category.icon,
                },
                {
                  id: "txn-food",
                  type: "dena",
                  amount: 250,
                  description: "Lunch",
                  date: "2026-04-01T12:00:00.000Z",
                  category: "food",
                  categoryLabel: "Food",
                  categoryIcon: "🍔",
                },
              ],
            },
          ],
        },
      ],
    };

    // Permanent 'other' category cannot be deleted
    expect(deleteCategory(withHistoryTxn, "other")).toBeNull();

    // Default categories (except 'other') can be deleted without breaking history
    const afterDefaultDelete = deleteCategory(withHistoryTxn, "food");
    expect(afterDefaultDelete).not.toBeNull();
    expect(afterDefaultDelete?.deletedDefaultCategories).toContain("food");
    expect(
      getAllCategories(afterDefaultDelete!).some((c) => c.id === "food"),
    ).toBe(false);
    const allCatsAfterDefault = getAllCategories(afterDefaultDelete!);
    expect(allCatsAfterDefault[allCatsAfterDefault.length - 1]?.id).toBe(
      "other",
    );

    const historicalFoodTxn =
      afterDefaultDelete!.books[0].members[0].transactions.find(
        (t) => t.id === "txn-food",
      )!;
    const resolvedFood = resolveTransactionCategory(
      historicalFoodTxn,
      allCatsAfterDefault,
    );
    expect(resolvedFood?.label).toBe("Food");
    expect(resolvedFood?.icon).toBe("🍔");

    // Deleting custom category removes it from future selection but keeps historical label & emoji intact
    const afterDelete = deleteCustomCategory(
      afterDefaultDelete!,
      added.category.id,
    );
    expect(afterDelete).not.toBeNull();
    expect(
      getAllCategories(afterDelete!).some((c) => c.id === added.category.id),
    ).toBe(false);

    const historicalGymTxn = afterDelete!.books[0].members[0].transactions.find(
      (t) => t.id === "txn-gym",
    )!;
    const resolvedGym = resolveTransactionCategory(
      historicalGymTxn,
      getAllCategories(afterDelete!),
    );
    expect(resolvedGym?.label).toBe("Gym");
    expect(resolvedGym?.icon).toBe("🏋️");

    // Backup & Restore round-trips custom emojis and deleted default categories
    const restored = parseBackup(createBackup(afterDelete!));
    expect(restored?.deletedDefaultCategories).toContain("food");
    const restoredWithCustom = parseBackup(createBackup(added.state));
    expect(
      restoredWithCustom?.customCategories?.find((c) => c.id === added.category.id)
        ?.icon,
    ).toBe("🏋️");
  });
});

describe("global transaction history aggregation, filtering, and search", () => {
  const members = [
    {
      id: "m1",
      name: "Aman",
      transactions: [
        {
          id: "t1",
          type: "lena" as const,
          amount: 7000,
          description: "Laptop Repair",
          date: "2026-04-02T10:00:00.000Z",
          category: "shopping",
        },
        {
          id: "t2",
          type: "dena" as const,
          amount: 250,
          description: "Coffee",
          date: "2026-03-20T09:00:00.000Z",
          category: "food",
        },
      ],
    },
    {
      id: "m2",
      name: "Riya",
      transactions: [
        {
          id: "t3",
          type: "lena" as const,
          amount: 1200,
          description: "Train Ticket",
          date: "2026-04-02T14:00:00.000Z",
          category: "train",
        },
      ],
    },
  ];

  it("collects and groups entries chronologically by date", () => {
    const entries = collectBookTransactions(members);
    expect(entries.map((e) => e.transaction.id)).toEqual(["t3", "t1", "t2"]);

    const groups = groupTransactionsByDate(entries);
    expect(groups).toHaveLength(2);
    expect(groups[0].entries).toHaveLength(2);
  });

  it("filters by month, type, member, category, and universal amount/text search", () => {
    const entries = collectBookTransactions(members);
    const categories = getAllCategories();

    expect(
      filterBookTransactions(entries, {
        month: "2026-04",
        type: "lena",
        memberId: "m1",
        categoryId: "shopping",
        search: "₹7,000",
        categories,
      }).map((e) => e.transaction.id),
    ).toEqual(["t1"]);

    expect(
      filterBookTransactions(entries, {
        month: "all",
        type: "all",
        memberId: "all",
        categoryId: "all",
        search: "7000",
        categories,
      }).map((e) => e.transaction.id),
    ).toEqual(["t1"]);

    expect(
      filterBookTransactions(entries, {
        month: "all",
        type: "all",
        memberId: "all",
        categoryId: "all",
        search: "riya",
        categories,
      }).map((e) => e.transaction.id),
    ).toEqual(["t3"]);
  });

  it("supports optional date range, amount range, validation helpers, and combined AND filters", () => {
    const decimalEntries = collectBookTransactions([
      ...members,
      {
        id: "m3",
        name: "Rahul",
        transactions: [
          {
            id: "t4",
            type: "lena" as const,
            amount: 550.5,
            description: "Team Dinner",
            date: "2026-12-10T18:30:00.000Z",
            category: "custom-dining",
            categoryLabel: "Dining Out",
          },
          {
            id: "t5",
            type: "lena" as const,
            amount: 2500,
            description: "Flight Booking",
            date: "2026-12-16T10:00:00.000Z",
            category: "flight",
          },
        ],
      },
    ]);
    const categories = [
      ...getAllCategories(),
      {
        id: "custom-dining",
        label: "Dining Out",
        icon: "🍽️",
        color: "bg-sky-500/15 text-sky-400 border-sky-500/30",
        isCustom: true,
      },
    ];

    // Range validation helpers
    expect(isValidDateRange("2026-12-01", "2026-12-15")).toBe(true);
    expect(isValidDateRange("2026-12-01", "")).toBe(true);
    expect(isValidDateRange("", "2026-12-15")).toBe(true);
    expect(isValidDateRange("2026-12-15", "2026-12-01")).toBe(false);

    expect(isValidAmountRange(100, 2000)).toBe(true);
    expect(isValidAmountRange(100, null)).toBe(true);
    expect(isValidAmountRange(null, 2000)).toBe(true);
    expect(isValidAmountRange(2000.01, 2000)).toBe(false);

    // From Date only
    expect(
      filterBookTransactions(decimalEntries, {
        month: "all",
        type: "all",
        memberId: "all",
        categoryId: "all",
        fromDate: "2026-12-01",
        search: "",
        categories,
      }).map((e) => e.transaction.id),
    ).toEqual(["t5", "t4"]);

    // To Date only
    expect(
      filterBookTransactions(decimalEntries, {
        month: "all",
        type: "all",
        memberId: "all",
        categoryId: "all",
        toDate: "2026-03-31",
        search: "",
        categories,
      }).map((e) => e.transaction.id),
    ).toEqual(["t2"]);

    // Minimum amount only & Maximum amount only (decimal precision)
    expect(
      filterBookTransactions(decimalEntries, {
        month: "all",
        type: "all",
        memberId: "all",
        categoryId: "all",
        minAmount: 550.5,
        search: "",
        categories,
      }).map((e) => e.transaction.id),
    ).toEqual(["t5", "t4", "t3", "t1"]);

    expect(
      filterBookTransactions(decimalEntries, {
        month: "all",
        type: "all",
        memberId: "all",
        categoryId: "all",
        maxAmount: 550.5,
        search: "",
        categories,
      }).map((e) => e.transaction.id),
    ).toEqual(["t4", "t2"]);

    // Combined AND across Month + Type + Member + Custom Category + Date Range + Amount Range + Search
    expect(
      filterBookTransactions(decimalEntries, {
        month: "2026-12",
        type: "lena",
        memberId: "m3",
        categoryId: "custom-dining",
        fromDate: "2026-12-01",
        toDate: "2026-12-15",
        minAmount: 100,
        maxAmount: 2000,
        search: "Dinner",
        categories,
      }).map((e) => e.transaction.id),
    ).toEqual(["t4"]);

    // Non-matching AND combination yields empty list cleanly
    expect(
      filterBookTransactions(decimalEntries, {
        month: "2026-12",
        type: "dena",
        memberId: "m3",
        categoryId: "custom-dining",
        fromDate: "2026-12-01",
        toDate: "2026-12-15",
        minAmount: 100,
        maxAmount: 2000,
        search: "Dinner",
        categories,
      }),
    ).toEqual([]);
  });
});
