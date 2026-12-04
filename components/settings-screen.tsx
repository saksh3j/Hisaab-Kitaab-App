"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Download,
  HardDrive,
  Heart,
  Info,
  Moon,
  Sun,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AppState, parseBackup } from "@/lib/store";
import {
  AppDataStats,
  downloadBackup,
  formatStorageSize,
  getAppDataStats,
  getStoredDataSizeBytes,
} from "@/lib/backup";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";

type ActiveSettingsSection = "theme" | "backup" | "storage" | "about" | null;

interface SettingsScreenProps {
  state: AppState;
  onBack: () => void;
  onRestoreState: (restoredState: AppState) => boolean;
  onClearAllData: () => void;
}

const APP_VERSION = "0.1.0";

export function SettingsScreen({
  state,
  onBack,
  onRestoreState,
  onClearAllData,
}: SettingsScreenProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [activeSection, setActiveSection] =
    useState<ActiveSettingsSection>(null);
  const [restoreError, setRestoreError] = useState("");
  const [pendingRestore, setPendingRestore] = useState<{
    state: AppState;
    fileName: string;
    stats: AppDataStats;
  } | null>(null);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentThemeLabel = mounted
    ? resolvedTheme === "dark"
      ? "Dark"
      : "Light"
    : "Light";

  const stats = useMemo(() => getAppDataStats(state), [state]);
  const storageSizeLabel = useMemo(
    () => formatStorageSize(getStoredDataSizeBytes(state)),
    [state],
  );

  const closeSection = () => {
    setActiveSection(null);
    setRestoreError("");
  };

  useBackHandler(pendingRestore !== null, () => setPendingRestore(null));
  useBackHandler(showClearAllConfirm, () => setShowClearAllConfirm(false));
  const restoreConfirmTransition = useModalTransition(
    pendingRestore !== null,
    180,
  );
  const clearAllConfirmTransition = useModalTransition(
    showClearAllConfirm,
    180,
  );

  const handleBackupFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setRestoreError("");

    try {
      const content = await file.text();
      const parsed = parseBackup(content);
      if (!parsed || parsed.books.length === 0) {
        const message =
          "Invalid backup file. Please select a valid Hisaab Kitaab backup (.json).";
        setRestoreError(message);
        toast.error(message);
        return;
      }

      setPendingRestore({
        state: parsed,
        fileName: file.name,
        stats: getAppDataStats(parsed),
      });
    } catch {
      const message = "Unable to read the selected backup file.";
      setRestoreError(message);
      toast.error(message);
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingRestore) return;
    const restored = onRestoreState(pendingRestore.state);
    if (restored) {
      setPendingRestore(null);
      setActiveSection(null);
      setRestoreError("");
      toast.success("Backup restored successfully.");
    }
  };

  const handleConfirmClearAll = () => {
    setShowClearAllConfirm(false);
    setActiveSection(null);
    onClearAllData();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur-md safe-top">
        <div className="flex items-center gap-2 px-3 py-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="rounded-lg p-2 -ml-1 text-foreground transition-colors hover:bg-muted active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-base font-semibold text-foreground">Settings</h1>
        </div>
      </header>

      {/* Main Settings List */}
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-4">
        <div className="overflow-hidden rounded-2xl border border-border bg-card divide-y divide-border">
          {/* App Theme */}
          <button
            type="button"
            onClick={() => setActiveSection("theme")}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40 active:bg-muted/60"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
              {mounted && resolvedTheme === "dark" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </div>
            <span className="flex-1 text-sm font-medium text-foreground">
              App Theme
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              {currentThemeLabel}
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>

          {/* Backup & Restore */}
          <button
            type="button"
            onClick={() => {
              setRestoreError("");
              setActiveSection("backup");
            }}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40 active:bg-muted/60"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
              <Download className="h-4 w-4" />
            </div>
            <span className="flex-1 text-sm font-medium text-foreground">
              Backup &amp; Restore
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>

          {/* Manage Storage */}
          <button
            type="button"
            onClick={() => setActiveSection("storage")}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40 active:bg-muted/60"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
              <HardDrive className="h-4 w-4" />
            </div>
            <span className="flex-1 text-sm font-medium text-foreground">
              Manage Storage
            </span>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {storageSizeLabel}
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>

          {/* About */}
          <button
            type="button"
            onClick={() => setActiveSection("about")}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40 active:bg-muted/60"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
              <Info className="h-4 w-4" />
            </div>
            <span className="flex-1 text-sm font-medium text-foreground">
              About
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </div>
      </main>

      {/* Theme Sheet */}
      <SettingsSheet
        isOpen={activeSection === "theme"}
        title="App Theme"
        subtitle="Choose how Hisaab Kitaab looks on this device."
        onClose={closeSection}
      >
        <div className="space-y-2">
          {(
            [
              { id: "light", label: "Light", icon: Sun },
              { id: "dark", label: "Dark", icon: Moon },
            ] as const
          ).map((option) => {
            const Icon = option.icon;
            const isSelected =
              mounted &&
              (resolvedTheme === option.id ||
                (!resolvedTheme && option.id === "light"));

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  setTheme(option.id);
                  closeSection();
                }}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors ${
                  isSelected
                    ? "border-foreground/25 bg-foreground/5"
                    : "border-border bg-background hover:bg-muted/40"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">
                    {option.label}
                  </span>
                </div>
                {isSelected && <Check className="h-4 w-4 text-foreground" />}
              </button>
            );
          })}
        </div>
      </SettingsSheet>

      {/* Backup & Restore Sheet */}
      <SettingsSheet
        isOpen={activeSection === "backup"}
        title="Backup & Restore"
        subtitle="Export a backup file or restore an existing backup."
        onClose={closeSection}
      >
        <div className="space-y-3">
          <div className="rounded-2xl border border-border bg-muted/30 px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Current Ledger Snapshot
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">
              {stats.booksCount} book{stats.booksCount === 1 ? "" : "s"} ·{" "}
              {stats.membersCount} member{stats.membersCount === 1 ? "" : "s"}{" "}
              · {stats.transactionsCount} transaction
              {stats.transactionsCount === 1 ? "" : "s"}
            </p>
          </div>

          {restoreError && (
            <div className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2.5 text-xs text-danger">
              {restoreError}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              downloadBackup(state);
              toast.success("Backup downloaded.");
            }}
            className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3 text-left transition-colors hover:bg-muted/40 active:scale-[0.99]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Download className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                Create Backup
              </p>
              <p className="text-xs text-muted-foreground">
                Download all books, members, and transactions (.json)
              </p>
            </div>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleBackupFileSelected}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3 text-left transition-colors hover:bg-muted/40 active:scale-[0.99]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
              <Upload className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                Restore from Backup
              </p>
              <p className="text-xs text-muted-foreground">
                Select a previously exported backup file (.json)
              </p>
            </div>
          </button>
        </div>
      </SettingsSheet>

      {/* Manage Storage Sheet */}
      <SettingsSheet
        isOpen={activeSection === "storage"}
        title="Manage Storage"
        subtitle="Inspect local device usage and manage stored data."
        onClose={closeSection}
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-muted/30 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Local Data Used
              </span>
              <span className="font-mono text-base font-bold text-foreground tabular-nums">
                {storageSizeLabel}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
              <div>
                <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                  {stats.booksCount}
                </p>
                <p className="text-[11px] text-muted-foreground">Books</p>
              </div>
              <div>
                <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                  {stats.membersCount}
                </p>
                <p className="text-[11px] text-muted-foreground">Members</p>
              </div>
              <div>
                <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                  {stats.transactionsCount}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Transactions
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowClearAllConfirm(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-semibold text-danger transition-colors hover:bg-danger/15 active:scale-[0.99]"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear All Data</span>
          </button>
        </div>
      </SettingsSheet>

      {/* About Sheet */}
      <SettingsSheet
        isOpen={activeSection === "about"}
        title="About"
        subtitle="Application and developer details"
        onClose={closeSection}
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-muted/25 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  Hisaab Kitaab
                </h3>
                <p className="text-xs text-muted-foreground">
                  Version {APP_VERSION}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-xs font-black tracking-[0.2em] text-primary-foreground">
                HK
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              A personal and group expense management application for tracking
              money, transactions and settlements.
            </p>
          </div>

          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background">
            <div className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-muted-foreground">Developer</span>
              <span className="font-medium text-foreground">Saksham Jain</span>
            </div>
            <div className="px-4 py-3 text-center">
              <p className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-foreground/85">
                <span>Made with</span>
                <Heart
                  className="h-3.5 w-3.5 fill-danger text-danger"
                  aria-hidden="true"
                />
                <span>by Saksham Jain</span>
              </p>
            </div>
          </div>
        </div>
      </SettingsSheet>

      {/* Restore Confirmation Dialog */}
      {restoreConfirmTransition.isMounted && pendingRestore && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/55"
            style={{
              opacity: restoreConfirmTransition.isVisible ? 1 : 0,
              transition: "opacity 140ms ease",
            }}
            onClick={() => setPendingRestore(null)}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="restore-backup-title"
            className="relative w-full max-w-sm rounded-2xl border border-border bg-popover p-5 shadow-2xl"
            style={{
              transform: `translate3d(0, ${restoreConfirmTransition.isVisible ? 0 : 10}px, 0)`,
              opacity: restoreConfirmTransition.isVisible ? 1 : 0.98,
              transition:
                "transform 180ms cubic-bezier(0.22,1,0.36,1), opacity 140ms ease",
            }}
          >
            <h3 id="restore-backup-title" className="mb-2 text-lg font-semibold">
              Restore Backup?
            </h3>
            <p className="mb-3 text-sm text-muted-foreground">
              Restoring from{" "}
              <span className="font-medium text-foreground break-all">
                {pendingRestore.fileName}
              </span>{" "}
              will replace your current books, members, and transactions.
            </p>
            <div className="mb-5 rounded-xl border border-border bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
              Backup contains {pendingRestore.stats.booksCount} book
              {pendingRestore.stats.booksCount === 1 ? "" : "s"},{" "}
              {pendingRestore.stats.membersCount} member
              {pendingRestore.stats.membersCount === 1 ? "" : "s"}, and{" "}
              {pendingRestore.stats.transactionsCount} transaction
              {pendingRestore.stats.transactionsCount === 1 ? "" : "s"}.
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="flex-1 rounded-lg bg-muted py-2.5 text-sm font-medium text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRestore}
                className="flex-1 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Restore Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Data Confirmation Dialog */}
      {clearAllConfirmTransition.isMounted && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/55"
            style={{
              opacity: clearAllConfirmTransition.isVisible ? 1 : 0,
              transition: "opacity 140ms ease",
            }}
            onClick={() => setShowClearAllConfirm(false)}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="clear-all-data-title"
            className="relative w-full max-w-sm rounded-2xl border border-border bg-popover p-5 shadow-2xl"
            style={{
              transform: `translate3d(0, ${clearAllConfirmTransition.isVisible ? 0 : 10}px, 0)`,
              opacity: clearAllConfirmTransition.isVisible ? 1 : 0.98,
              transition:
                "transform 180ms cubic-bezier(0.22,1,0.36,1), opacity 140ms ease",
            }}
          >
            <h3 id="clear-all-data-title" className="mb-2 text-lg font-semibold">
              Clear All Data?
            </h3>
            <p className="mb-5 text-sm text-muted-foreground">
              This permanently removes all books, members, transactions, and
              your profile name from this device. Your theme preference and
              offline app files are preserved. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowClearAllConfirm(false)}
                className="flex-1 rounded-lg bg-muted py-2.5 text-sm font-medium text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="flex-1 rounded-lg bg-danger py-2.5 text-sm font-semibold text-white"
              >
                Clear All Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingsSheet({
  isOpen,
  title,
  subtitle,
  onClose,
  children,
}: {
  isOpen: boolean;
  title: string;
  subtitle: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useBackHandler(isOpen, onClose);
  const transition = useModalTransition(isOpen, 220);
  const swipe = useSwipeToClose({ isOpen, onClose, resetDelay: 0 });

  if (!transition.isMounted) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-black/45 transition-opacity"
        style={{
          opacity: transition.isVisible ? swipe.overlayOpacity : 0,
          transition: swipe.isDragging ? "none" : "opacity 160ms ease",
        }}
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        className="relative flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-popover shadow-2xl safe-bottom sm:rounded-2xl"
        style={{
          transform: `translate3d(0, ${swipe.dragOffset + (transition.isVisible ? 0 : 18)}px, 0)`,
          opacity: transition.isVisible ? 1 : 0.98,
          transition: swipe.isDragging
            ? "none"
            : "transform 220ms cubic-bezier(0.22,1,0.36,1), opacity 180ms ease",
          willChange: "transform, opacity",
          backfaceVisibility: "hidden",
        }}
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
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="rounded-lg p-1.5 hover:bg-muted"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        <div className="app-scrollbar flex-1 overflow-y-auto px-4 py-4">
          {children}
        </div>
      </div>
    </div>
  );
}
