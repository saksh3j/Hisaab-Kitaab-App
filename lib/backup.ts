import { AppState, STORAGE_KEY, createBackup } from "@/lib/store";

export interface AppDataStats {
  booksCount: number;
  membersCount: number;
  transactionsCount: number;
}

export function downloadBackup(state: AppState) {
  const blob = new Blob([createBackup(state)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);

  anchor.href = url;
  anchor.download = `hisaab-kitaab-backup-${date}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function getAppDataStats(state: AppState): AppDataStats {
  let membersCount = 0;
  let transactionsCount = 0;

  state.books.forEach((book) => {
    membersCount += book.members.length;
    book.members.forEach((member) => {
      transactionsCount += member.transactions.length;
    });
  });

  return {
    booksCount: state.books.length,
    membersCount,
    transactionsCount,
  };
}

export function getStoredDataSizeBytes(state: AppState): number {
  let raw: string | null = null;
  if (typeof window !== "undefined") {
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      raw = null;
    }
  }

  const serialized = raw ?? JSON.stringify(state);
  return new TextEncoder().encode(serialized).length;
}

export function formatStorageSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}
