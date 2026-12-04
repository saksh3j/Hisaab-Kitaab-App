import { AvatarData } from "@/lib/avatar";

export type DefaultTransactionCategory =
  | "cash"
  | "food"
  | "travel"
  | "train"
  | "shopping"
  | "hotel"
  | "fuel"
  | "medical"
  | "recharge"
  | "other";

export type TransactionCategory = string;

export interface CategoryItem {
  id: string;
  label: string;
  icon: string;
  color: string;
  isCustom?: boolean;
}

export interface Transaction {
  id: string;
  type: "lena" | "dena";
  amount: number;
  description: string;
  date: string;
  clearedAt?: string;
  category?: TransactionCategory;
  categoryLabel?: string;
  categoryIcon?: string;
  splitWith?: string[];
  isGroupTransaction?: boolean;
}

export interface TransactionSplit {
  memberId: string;
  amount: number;
}

export const CATEGORIES: CategoryItem[] = [
  {
    id: "cash",
    label: "Cash",
    icon: "💵",
    color:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35",
  },
  {
    id: "food",
    label: "Food",
    icon: "🍔",
    color:
      "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/35",
  },
  {
    id: "travel",
    label: "Travel",
    icon: "✈️",
    color: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35",
  },
  {
    id: "train",
    label: "Train",
    icon: "🚆",
    color:
      "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/35",
  },
  {
    id: "shopping",
    label: "Shopping",
    icon: "🛍️",
    color: "bg-pink-500/15 text-pink-700 dark:text-pink-300 border-pink-500/35",
  },
  {
    id: "hotel",
    label: "Hotel",
    icon: "🏨",
    color:
      "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/35",
  },
  {
    id: "fuel",
    label: "Fuel",
    icon: "⛽",
    color:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35",
  },
  {
    id: "medical",
    label: "Medical",
    icon: "💊",
    color: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/35",
  },
  {
    id: "recharge",
    label: "Recharge",
    icon: "📱",
    color: "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/35",
  },
  {
    id: "other",
    label: "Other",
    icon: "📦",
    color:
      "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/35",
  },
];

export interface Member {
  id: string;
  name: string;
  email?: string;
  phone?: string; // legacy local-storage field
  avatar?: AvatarData;
  transactions: Transaction[];
}

export interface Book {
  id: string;
  name: string;
  createdAt: string;
  members: Member[];
}

export interface AppState {
  books: Book[];
  activeBookId: string;
  userName?: string;
  userEmail?: string;
  userAvatar?: AvatarData;
  customCategories?: CategoryItem[];
  deletedDefaultCategories?: string[];
}

export const STORAGE_KEY = "hisaab-kitaab-data";
export const THEME_STORAGE_KEY = "hk-theme";
export const BACKUP_APP_NAME = "Hisaab Kitaab";
export const BACKUP_VERSION = 2;

export type ThemePreference = "light" | "dark" | "system";

export interface BackupPreferences {
  theme?: ThemePreference;
}

export interface BackupFile {
  app?: string;
  formatVersion?: number;
  version?: number;
  exportedAt: string;
  data?: AppState;
  state?: AppState;
  preferences?: BackupPreferences;
}

export interface ParsedBackupResult {
  state: AppState;
  preferences?: BackupPreferences;
}

export type SaveStateResult =
  | { ok: true }
  | { ok: false; error: "storage-unavailable" | "storage-full" };

function createDefaultBook(): Book {
  return {
    id: "default",
    name: "Main Hisaab",
    createdAt: new Date().toISOString(),
    members: [],
  };
}

export function createDefaultState(): AppState {
  const defaultBook = createDefaultBook();
  return { books: [defaultBook], activeBookId: defaultBook.id };
}

function isValidTransaction(value: unknown): value is Transaction {
  if (!value || typeof value !== "object") return false;
  const txn = value as Partial<Transaction>;

  if (
    typeof txn.id !== "string" ||
    !txn.id.trim() ||
    (txn.type !== "lena" && txn.type !== "dena") ||
    typeof txn.amount !== "number" ||
    !Number.isFinite(txn.amount) ||
    txn.amount <= 0 ||
    typeof txn.description !== "string" ||
    typeof txn.date !== "string" ||
    !txn.date.trim() ||
    Number.isNaN(new Date(txn.date).getTime())
  ) {
    return false;
  }

  if (txn.clearedAt !== undefined && typeof txn.clearedAt !== "string") {
    return false;
  }
  if (
    txn.splitWith !== undefined &&
    (!Array.isArray(txn.splitWith) ||
      !txn.splitWith.every((id) => typeof id === "string"))
  ) {
    return false;
  }

  return true;
}

function isValidAvatarData(value: unknown): value is AvatarData {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<AvatarData>;
  if (candidate.kind === "preset") {
    return (
      typeof candidate.presetId === "string" &&
      Boolean(candidate.presetId.trim()) &&
      typeof candidate.bgColor === "string" &&
      Boolean(candidate.bgColor.trim())
    );
  }
  if (candidate.kind === "upload") {
    return (
      typeof candidate.dataUrl === "string" &&
      candidate.dataUrl.startsWith("data:image/")
    );
  }
  return false;
}

function isValidCustomCategory(value: unknown): value is CategoryItem {
  if (!value || typeof value !== "object") return false;
  const cat = value as Partial<CategoryItem>;
  return (
    typeof cat.id === "string" &&
    Boolean(cat.id.trim()) &&
    typeof cat.label === "string" &&
    Boolean(cat.label.trim()) &&
    typeof cat.icon === "string" &&
    typeof cat.color === "string"
  );
}

function isValidMember(value: unknown): value is Member {
  if (!value || typeof value !== "object") return false;
  const member = value as Partial<Member>;

  if (member.avatar !== undefined && !isValidAvatarData(member.avatar)) {
    return false;
  }

  return (
    typeof member.id === "string" &&
    Boolean(member.id.trim()) &&
    typeof member.name === "string" &&
    Boolean(member.name.trim()) &&
    Array.isArray(member.transactions) &&
    member.transactions.every(isValidTransaction)
  );
}

function isAppState(value: unknown): value is AppState {
  if (!value || typeof value !== "object") return false;

  const candidate = value as Partial<AppState>;
  if (
    candidate.userAvatar !== undefined &&
    !isValidAvatarData(candidate.userAvatar)
  ) {
    return false;
  }

  if (
    candidate.customCategories !== undefined &&
    (!Array.isArray(candidate.customCategories) ||
      !candidate.customCategories.every(isValidCustomCategory))
  ) {
    return false;
  }

  if (
    candidate.deletedDefaultCategories !== undefined &&
    (!Array.isArray(candidate.deletedDefaultCategories) ||
      !candidate.deletedDefaultCategories.every((id) => typeof id === "string"))
  ) {
    return false;
  }

  return (
    Array.isArray(candidate.books) &&
    candidate.books.length > 0 &&
    typeof candidate.activeBookId === "string" &&
    candidate.books.every(
      (book) =>
        book &&
        typeof book.id === "string" &&
        Boolean(book.id.trim()) &&
        typeof book.name === "string" &&
        Boolean(book.name.trim()) &&
        Array.isArray(book.members) &&
        book.members.every(isValidMember),
    )
  );
}

export function migrateState(value: unknown): AppState | null {
  if (!value || typeof value !== "object") return null;

  const legacy = value as { members?: Member[]; books?: Book[] };
  if (Array.isArray(legacy.members) && !legacy.books) {
    const migratedBook: Book = {
      id: "default",
      name: "Main Hisaab",
      createdAt: new Date().toISOString(),
      members: legacy.members,
    };
    return { books: [migratedBook], activeBookId: migratedBook.id };
  }

  if (!isAppState(value)) return null;

  const activeBookExists = value.books.some(
    (book) => book.id === value.activeBookId,
  );
  if (value.books.length === 0) return createDefaultState();

  return {
    ...value,
    activeBookId: activeBookExists ? value.activeBookId : value.books[0].id,
  };
}

function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function parseBackupWithPreferences(
  serialized: string,
): ParsedBackupResult | null {
  try {
    const parsed = JSON.parse(serialized) as BackupFile | AppState;
    if (!parsed || typeof parsed !== "object") return null;

    let rawState: unknown = parsed;
    let preferences: BackupPreferences | undefined;

    if ("data" in parsed || "state" in parsed || "formatVersion" in parsed || "app" in parsed) {
      const file = parsed as BackupFile;
      if (file.app !== undefined && file.app !== BACKUP_APP_NAME) {
        return null;
      }

      const fileVersion = file.formatVersion ?? file.version;
      if (
        fileVersion !== undefined &&
        (typeof fileVersion !== "number" ||
          !Number.isInteger(fileVersion) ||
          fileVersion < 1 ||
          fileVersion > BACKUP_VERSION)
      ) {
        return null;
      }

      rawState = file.data ?? file.state;
      if (file.preferences && typeof file.preferences === "object") {
        if (isThemePreference(file.preferences.theme)) {
          preferences = { theme: file.preferences.theme };
        }
      }
    }

    const migrated = migrateState(rawState);
    if (!migrated) return null;

    return { state: migrated, preferences };
  } catch {
    return null;
  }
}

export function parseBackup(serialized: string): AppState | null {
  return parseBackupWithPreferences(serialized)?.state ?? null;
}

export function createBackup(
  state: AppState,
  preferences?: BackupPreferences,
): string {
  const backup: BackupFile = {
    app: BACKUP_APP_NAME,
    formatVersion: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: state,
    ...(preferences?.theme ? { preferences: { theme: preferences.theme } } : {}),
  };

  return JSON.stringify(backup, null, 2);
}

export function getInitialState(): AppState {
  if (typeof window === "undefined") {
    return createDefaultState();
  }

  let stored: string | null = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    return createDefaultState();
  }

  if (stored) {
    return parseBackup(stored) ?? createDefaultState();
  }

  return createDefaultState();
}

export function saveState(state: AppState): SaveStateResult {
  if (typeof window === "undefined") {
    return { ok: false, error: "storage-unavailable" };
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (error) {
    const name = error instanceof DOMException ? error.name : "";
    return {
      ok: false,
      error: name === "QuotaExceededError" ? "storage-full" : "storage-unavailable",
    };
  }
}

export function clearAllAppData(): AppState {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors and still return clean default state.
    }
  }
  return createDefaultState();
}

export function getActiveBook(state: AppState): Book {
  return state.books.find((b) => b.id === state.activeBookId) ?? state.books[0];
}

export function isTransactionCleared(transaction: Transaction): boolean {
  return Boolean(transaction.clearedAt);
}

export function getActiveTransactions(
  transactions: Transaction[],
): Transaction[] {
  return transactions.filter(
    (transaction) => !isTransactionCleared(transaction),
  );
}

export function calculateTransactionSummary(transactions: Transaction[]) {
  const activeTransactions = getActiveTransactions(transactions);

  return activeTransactions.reduce(
    (acc, transaction) => {
      if (transaction.type === "lena") {
        acc.totalLena = roundMoney(acc.totalLena + transaction.amount);
        acc.balance = roundMoney(acc.balance + transaction.amount);
      } else {
        acc.totalDena = roundMoney(acc.totalDena + transaction.amount);
        acc.balance = roundMoney(acc.balance - transaction.amount);
      }
      return acc;
    },
    {
      totalLena: 0,
      totalDena: 0,
      balance: 0,
      activeCount: activeTransactions.length,
      clearedCount: transactions.length - activeTransactions.length,
    },
  );
}

export function calculateBalance(member: Member): number {
  return calculateTransactionSummary(member.transactions).balance;
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function sanitizeMoneyInput(value: string): string {
  const cleaned = value.replace(/[^\d.]/g, "");
  const parts = cleaned.split(".");
  const integerPart = parts[0] ?? "";
  const decimalPart = parts.slice(1).join("").slice(0, 2);

  if (cleaned.startsWith(".")) {
    return `0.${decimalPart}`;
  }

  if (parts.length === 1) {
    return integerPart;
  }

  return `${integerPart}.${decimalPart}`;
}

export function parseMoneyInput(value: string): number {
  if (!value.trim()) return 0;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? roundMoney(parsed) : 0;
}

export function formatMoneyInput(value: number): string {
  if (value <= 0) return "";
  return roundMoney(value)
    .toFixed(2)
    .replace(/\.00$/, "")
    .replace(/(\.\d)0$/, "$1");
}

export function toMinorUnits(amount: number): number {
  return Math.round(roundMoney(amount) * 100);
}

export function fromMinorUnits(amount: number): number {
  return roundMoney(amount / 100);
}

export function formatCurrency(amount: number): string {
  return "₹" + currencyFormatter.format(Math.abs(roundMoney(amount)));
}

export function formatSignedCurrency(amount: number): string {
  const roundedAmount = roundMoney(amount);
  const sign = roundedAmount > 0 ? "+" : roundedAmount < 0 ? "-" : "";
  return sign + formatCurrency(roundedAmount);
}

/** Extracts the user's first name for compact header greetings while leaving full names intact. */
export function getFirstName(fullName?: string, fallback = "there"): string {
  const trimmed = fullName?.trim();
  if (!trimmed) return fallback;
  return trimmed.split(/\s+/)[0] || fallback;
}

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseTransactionDate(dateStr: string): Date {
  if (DATE_ONLY_REGEX.test(dateStr)) {
    const [year, month, day] = dateStr.split("-").map(Number);
    return new Date(year, month - 1, day, 12, 0, 0, 0);
  }
  return new Date(dateStr);
}

export function toDateInputValue(dateStr: string): string {
  if (DATE_ONLY_REGEX.test(dateStr)) {
    return dateStr;
  }

  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function applyDateInputValue(
  originalDate: string,
  nextDateInput: string,
): string {
  if (!DATE_ONLY_REGEX.test(nextDateInput)) {
    return originalDate;
  }

  if (nextDateInput === toDateInputValue(originalDate)) {
    return originalDate;
  }

  const [year, month, day] = nextDateInput.split("-").map(Number);
  const calendarCheck = new Date(year, month - 1, day);
  if (
    calendarCheck.getFullYear() !== year ||
    calendarCheck.getMonth() !== month - 1 ||
    calendarCheck.getDate() !== day
  ) {
    return originalDate;
  }

  const parsedOriginal = new Date(originalDate);
  const hasTimeComponent =
    !DATE_ONLY_REGEX.test(originalDate) &&
    !Number.isNaN(parsedOriginal.getTime());

  const hours = hasTimeComponent ? parsedOriginal.getHours() : 12;
  const minutes = hasTimeComponent ? parsedOriginal.getMinutes() : 0;
  const seconds = hasTimeComponent ? parsedOriginal.getSeconds() : 0;
  const ms = hasTimeComponent ? parsedOriginal.getMilliseconds() : 0;

  return new Date(
    year,
    month - 1,
    day,
    hours,
    minutes,
    seconds,
    ms,
  ).toISOString();
}

export function formatDate(dateStr: string): string {
  const date = parseTransactionDate(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;

  const now = new Date();
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const dateStart = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
  const days = Math.round((todayStart - dateStart) / (1000 * 60 * 60 * 24));

  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) return `${days}d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function getTransactionMonthKey(dateStr: string): string {
  const date = parseTransactionDate(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function formatTransactionMonth(monthKey: string): string {
  const [yearPart, monthPart] = monthKey.split("-");
  const year = Number(yearPart);
  const month = Number(monthPart);

  if (!year || !month) return monthKey;

  return new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

export interface TransactionEditUpdates {
  type: "lena" | "dena";
  description: string;
  amount: number;
  date: string;
  category?: TransactionCategory;
  categoryLabel?: string;
  categoryIcon?: string;
}

const CUSTOM_CATEGORY_COLORS = [
  "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/35",
  "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35",
  "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35",
  "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35",
  "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35",
];

export function getAllCategories(
  state?: Pick<AppState, "customCategories" | "deletedDefaultCategories">,
): CategoryItem[] {
  const hiddenDefaults = new Set(state?.deletedDefaultCategories ?? []);
  hiddenDefaults.delete("other");

  const defaultWithoutOther = CATEGORIES.filter(
    (cat) => cat.id !== "other" && !hiddenDefaults.has(cat.id),
  );
  const custom = (state?.customCategories ?? []).map((cat) => ({
    ...cat,
    isCustom: true,
  }));
  const otherCategory = CATEGORIES.find((cat) => cat.id === "other");

  return otherCategory
    ? [...defaultWithoutOther, ...custom, otherCategory]
    : [...defaultWithoutOther, ...custom];
}

export function resolveTransactionCategory(
  transaction: Pick<Transaction, "category" | "categoryLabel" | "categoryIcon">,
  categories: CategoryItem[] = CATEGORIES,
): CategoryItem | null {
  if (!transaction.category) return null;

  const matched = categories.find((item) => item.id === transaction.category);
  if (matched) return matched;

  const builtIn = CATEGORIES.find((item) => item.id === transaction.category);
  if (builtIn) return builtIn;

  const fallbackLabel =
    transaction.categoryLabel?.trim() ||
    transaction.category
      .replace(/^custom-/, "")
      .replace(/-[a-z0-9]{4,}$/i, "")
      .replace(/-/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase()) ||
    "Other";

  return {
    id: transaction.category,
    label: fallbackLabel,
    icon: transaction.categoryIcon?.trim() || "",
    color: "bg-neutral-500/15 text-neutral-400 border-neutral-500/30",
    isCustom: true,
  };
}

export function addCustomCategory(
  state: AppState,
  rawLabel: string,
  icon = "",
): { ok: true; state: AppState; category: CategoryItem } | { ok: false; error: string } {
  const trimmedLabel = rawLabel.trim();
  if (!trimmedLabel) {
    return { ok: false, error: "Category name is required." };
  }

  const existing = getAllCategories(state);
  const isDuplicate = existing.some(
    (item) => item.label.toLowerCase() === trimmedLabel.toLowerCase(),
  );
  if (isDuplicate) {
    return { ok: false, error: `"${trimmedLabel}" category already exists.` };
  }

  const slug =
    trimmedLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "category";
  const currentCustom = state.customCategories ?? [];
  const color =
    CUSTOM_CATEGORY_COLORS[currentCustom.length % CUSTOM_CATEGORY_COLORS.length];

  const newCategory: CategoryItem = {
    id: `custom-${slug}-${generateId().slice(-4)}`,
    label: trimmedLabel,
    icon: icon.trim(),
    color,
    isCustom: true,
  };

  return {
    ok: true,
    category: newCategory,
    state: {
      ...state,
      customCategories: [...currentCustom, newCategory],
    },
  };
}

export function deleteCategory(
  state: AppState,
  categoryId: string,
): AppState | null {
  if (categoryId === "other") {
    return null;
  }

  if (CATEGORIES.some((builtIn) => builtIn.id === categoryId)) {
    const currentDeleted = state.deletedDefaultCategories ?? [];
    if (currentDeleted.includes(categoryId)) return null;
    return {
      ...state,
      deletedDefaultCategories: [...currentDeleted, categoryId],
    };
  }

  const currentCustom = state.customCategories ?? [];
  if (!currentCustom.some((item) => item.id === categoryId)) {
    return null;
  }

  return {
    ...state,
    customCategories: currentCustom.filter((item) => item.id !== categoryId),
  };
}

export const deleteCustomCategory = deleteCategory;

export function updateMemberTransaction(
  state: AppState,
  memberId: string,
  transactionId: string,
  updates: TransactionEditUpdates,
): AppState | null {
  const trimmedDescription = updates.description.trim();
  const normalizedAmount = roundMoney(updates.amount);

  if (
    (updates.type !== "lena" && updates.type !== "dena") ||
    !trimmedDescription ||
    !Number.isFinite(normalizedAmount) ||
    normalizedAmount <= 0 ||
    !updates.date.trim() ||
    Number.isNaN(parseTransactionDate(updates.date).getTime())
  ) {
    return null;
  }

  const activeBook = getActiveBook(state);
  const targetMember = activeBook.members.find((m) => m.id === memberId);
  if (!targetMember) return null;

  const targetTransaction = targetMember.transactions.find(
    (t) => t.id === transactionId,
  );
  if (!targetTransaction) return null;

  return {
    ...state,
    books: state.books.map((book) => {
      if (book.id !== activeBook.id) return book;
      return {
        ...book,
        members: book.members.map((member) => {
          if (member.id !== memberId) return member;
          return {
            ...member,
            transactions: member.transactions.map((transaction) =>
              transaction.id === transactionId
                ? {
                    ...transaction,
                    type: updates.type,
                    description: trimmedDescription,
                    amount: normalizedAmount,
                    date: updates.date,
                    category: updates.category,
                    categoryLabel: updates.categoryLabel,
                    categoryIcon: updates.categoryIcon,
                  }
                : transaction,
            ),
          };
        }),
      };
    }),
  };
}

export function clearMemberTransactions(
  state: AppState,
  memberId: string,
): AppState | null {
  const activeBook = getActiveBook(state);
  const targetMember = activeBook.members.find((m) => m.id === memberId);
  if (!targetMember || targetMember.transactions.length === 0) {
    return null;
  }

  return {
    ...state,
    books: state.books.map((book) => {
      if (book.id !== activeBook.id) return book;
      return {
        ...book,
        members: book.members.map((member) =>
          member.id === memberId ? { ...member, transactions: [] } : member,
        ),
      };
    }),
  };
}

export function moveMemberTransaction(
  state: AppState,
  sourceMemberId: string,
  destinationMemberId: string,
  transactionId: string,
  updates?: TransactionEditUpdates,
): AppState | null {
  if (!sourceMemberId || !destinationMemberId || sourceMemberId === destinationMemberId) {
    return null;
  }

  const activeBook = getActiveBook(state);
  const sourceMember = activeBook.members.find((m) => m.id === sourceMemberId);
  const destinationMember = activeBook.members.find(
    (m) => m.id === destinationMemberId,
  );
  if (!sourceMember || !destinationMember) {
    return null;
  }

  const targetTransaction = sourceMember.transactions.find(
    (t) => t.id === transactionId,
  );
  if (!targetTransaction) {
    return null;
  }

  let transferredTransaction: Transaction = targetTransaction;
  if (updates) {
    const trimmedDescription = updates.description.trim();
    const normalizedAmount = roundMoney(updates.amount);

    if (
      (updates.type !== "lena" && updates.type !== "dena") ||
      !trimmedDescription ||
      !Number.isFinite(normalizedAmount) ||
      normalizedAmount <= 0 ||
      !updates.date.trim() ||
      Number.isNaN(parseTransactionDate(updates.date).getTime())
    ) {
      return null;
    }

    transferredTransaction = {
      ...targetTransaction,
      type: updates.type,
      description: trimmedDescription,
      amount: normalizedAmount,
      date: updates.date,
      category: updates.category,
      categoryLabel: updates.categoryLabel,
      categoryIcon: updates.categoryIcon,
    };
  }

  return {
    ...state,
    books: state.books.map((book) => {
      if (book.id !== activeBook.id) return book;
      return {
        ...book,
        members: book.members.map((member) => {
          if (member.id === sourceMemberId) {
            return {
              ...member,
              transactions: member.transactions.filter(
                (transaction) => transaction.id !== transactionId,
              ),
            };
          }
          if (member.id === destinationMemberId) {
            return {
              ...member,
              transactions: [
                ...member.transactions.filter(
                  (transaction) => transaction.id !== transactionId,
                ),
                transferredTransaction,
              ],
            };
          }
          return member;
        }),
      };
    }),
  };
}
