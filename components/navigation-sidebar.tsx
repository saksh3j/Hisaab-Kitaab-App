"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronRight,
  Download,
  HardDrive,
  Heart,
  Info,
  Moon,
  Palette,
  Pencil,
  Plus,
  ReceiptIndianRupee,
  Settings,
  Sun,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  AppState,
  CategoryItem,
  ThemePreference,
  getFirstName,
  parseBackupWithPreferences,
} from "@/lib/store";
import { Avatar } from "@/components/avatar";
import { CategoryEmojiInput } from "@/components/category-emoji-input";
import {
  AppDataStats,
  downloadBackup,
  formatStorageSize,
  getAppDataStats,
  getStoredDataSizeBytes,
} from "@/lib/backup";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";

type SidebarView =
  | "root"
  | "customization"
  | "theme"
  | "categories"
  | "settings"
  | "backup"
  | "storage"
  | "about";

interface NavigationSidebarProps {
  isOpen: boolean;
  state: AppState;
  userName: string;
  activeBookName: string;
  membersCount: number;
  categories: CategoryItem[];
  edgeDragOffset: number | null;
  onClose: () => void;
  onOpenBooks: () => void;
  onOpenHistory: () => void;
  onOpenProfile: () => void;
  onAddCategory: (label: string, icon?: string) => CategoryItem | null;
  onDeleteCategory: (categoryId: string) => boolean;
  onRestoreState: (
    restoredState: AppState,
    restoredTheme?: ThemePreference,
  ) => boolean;
  onClearAllData: () => void;
}

const APP_VERSION = "1.1";
const DRAWER_MAX_WIDTH = 300;
const CLOSE_THRESHOLD = 85;
const CLOSE_VELOCITY = 0.45;

const VIEW_META: Record<
  Exclude<SidebarView, "root">,
  { title: string; subtitle: string }
> = {
  customization: {
    title: "Customization",
    subtitle: "Personalize how Hisaab Kitaab looks.",
  },
  theme: {
    title: "App Theme",
    subtitle: "Choose how Hisaab Kitaab looks on this device.",
  },
  categories: {
    title: "Manage Categories",
    subtitle: "Add or remove custom transaction categories.",
  },
  settings: {
    title: "Settings",
    subtitle: "Backup, restore and local storage management.",
  },
  backup: {
    title: "Backup & Restore",
    subtitle: "Export a backup file or restore an existing backup.",
  },
  storage: {
    title: "Manage Storage",
    subtitle: "Inspect local device usage and manage stored data.",
  },
  about: {
    title: "About",
    subtitle: "Application and developer details",
  },
};

export function NavigationSidebar({
  isOpen,
  state,
  userName,
  activeBookName,
  membersCount,
  categories,
  edgeDragOffset,
  onClose,
  onOpenBooks,
  onOpenHistory,
  onOpenProfile,
  onAddCategory,
  onDeleteCategory,
  onRestoreState,
  onClearAllData,
}: NavigationSidebarProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [viewStack, setViewStack] = useState<SidebarView[]>(["root"]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryEmoji, setNewCategoryEmoji] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryItem | null>(
    null,
  );
  const [restoreError, setRestoreError] = useState("");
  const [pendingRestore, setPendingRestore] = useState<{
    state: AppState;
    theme?: ThemePreference;
    fileName: string;
    stats: AppDataStats;
  } | null>(null);
  const [showClearAllConfirm, setShowClearAllConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setViewStack(["root"]);
      setRestoreError("");
      setNewCategoryName("");
      setNewCategoryEmoji("");
      setCategoryError("");
      setCategoryToDelete(null);
    }
  }, [isOpen]);

  const currentView = viewStack[viewStack.length - 1] ?? "root";

  const pushView = (view: SidebarView) => {
    setRestoreError("");
    setViewStack((prev) => [...prev, view]);
  };

  const popView = () => {
    setRestoreError("");
    setViewStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  useBackHandler(isOpen, onClose);
  useBackHandler(isOpen && viewStack.length >= 2, popView);
  useBackHandler(isOpen && viewStack.length >= 3, popView);
  useBackHandler(pendingRestore !== null, () => setPendingRestore(null));
  useBackHandler(showClearAllConfirm, () => setShowClearAllConfirm(false));
  useBackHandler(categoryToDelete !== null, () => setCategoryToDelete(null));

  const transition = useModalTransition(isOpen, 240);
  const restoreConfirmTransition = useModalTransition(
    pendingRestore !== null,
    180,
  );
  const clearAllConfirmTransition = useModalTransition(
    showClearAllConfirm,
    180,
  );
  const categoryDeleteTransition = useModalTransition(
    categoryToDelete !== null,
    180,
  );

  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const dragStartX = useRef(0);
  const dragStartY = useRef(0);
  const lastX = useRef(0);
  const lastTime = useRef(0);
  const velocity = useRef(0);
  const currentOffset = useRef(0);
  const isTracking = useRef(false);
  const isHorizontalDrag = useRef(false);

  const isEdgePreview = !isOpen && edgeDragOffset !== null && edgeDragOffset > 0;
  const shouldRenderDrawer = transition.isMounted || isEdgePreview;

  useEffect(() => {
    if (!shouldRenderDrawer) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [shouldRenderDrawer]);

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

  useEffect(() => {
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    if (!panel || !overlay) return;

    if (isEdgePreview && edgeDragOffset !== null) {
      const clamped = Math.min(DRAWER_MAX_WIDTH, Math.max(0, edgeDragOffset));
      const progress = clamped / DRAWER_MAX_WIDTH;
      panel.style.transition = "none";
      overlay.style.transition = "none";
      panel.style.transform = `translate3d(${clamped - DRAWER_MAX_WIDTH}px, 0, 0)`;
      overlay.style.opacity = String(progress);
      return;
    }

    panel.style.transition =
      "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)";
    overlay.style.transition = "opacity 200ms ease";
    panel.style.transform = `translate3d(${transition.isVisible ? "0" : "-100%"}, 0, 0)`;
    overlay.style.opacity = transition.isVisible ? "1" : "0";
  }, [isEdgePreview, edgeDragOffset, transition.isVisible]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!isOpen || e.touches.length !== 1) return;
    const touch = e.touches[0];
    dragStartX.current = touch.clientX;
    dragStartY.current = touch.clientY;
    lastX.current = touch.clientX;
    lastTime.current = performance.now();
    velocity.current = 0;
    currentOffset.current = 0;
    isTracking.current = true;
    isHorizontalDrag.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!isTracking.current || !isOpen || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const deltaX = touch.clientX - dragStartX.current;
    const deltaY = touch.clientY - dragStartY.current;

    if (!isHorizontalDrag.current) {
      if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) return;
      if (Math.abs(deltaY) > Math.abs(deltaX) || deltaX > 0) {
        isTracking.current = false;
        return;
      }
      isHorizontalDrag.current = true;
    }

    e.preventDefault();
    const drawerWidth = panelRef.current?.offsetWidth || DRAWER_MAX_WIDTH;
    const clamped = Math.min(0, Math.max(-drawerWidth, deltaX));
    currentOffset.current = clamped;

    const now = performance.now();
    const dt = now - lastTime.current;
    if (dt >= 4) {
      const instantVelocity = (touch.clientX - lastX.current) / dt;
      velocity.current = velocity.current * 0.4 + instantVelocity * 0.6;
      lastX.current = touch.clientX;
      lastTime.current = now;
    }

    if (panelRef.current && overlayRef.current) {
      panelRef.current.style.transition = "none";
      overlayRef.current.style.transition = "none";
      panelRef.current.style.transform = `translate3d(${clamped}px, 0, 0)`;
      overlayRef.current.style.opacity = String(
        Math.max(0, 1 + clamped / drawerWidth),
      );
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!isTracking.current) return;
    isTracking.current = false;

    if (!isHorizontalDrag.current) return;
    isHorizontalDrag.current = false;

    const drawerWidth = panelRef.current?.offsetWidth || DRAWER_MAX_WIDTH;
    const shouldClose =
      currentOffset.current <= -(drawerWidth * 0.32) ||
      (currentOffset.current <= -36 && velocity.current <= -0.55);

    if (shouldClose) {
      onClose();
      return;
    }

    if (panelRef.current && overlayRef.current) {
      panelRef.current.style.transition =
        "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)";
      overlayRef.current.style.transition = "opacity 180ms ease";
      panelRef.current.style.transform = "translate3d(0, 0, 0)";
      overlayRef.current.style.opacity = "1";
    }
  };

  const handleBackupFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setRestoreError("");

    try {
      const content = await file.text();
      const parsed = parseBackupWithPreferences(content);
      if (!parsed || parsed.state.books.length === 0) {
        const message =
          "Invalid backup file. Please select a valid Hisaab Kitaab backup (.json).";
        setRestoreError(message);
        toast.error(message);
        return;
      }

      setPendingRestore({
        state: parsed.state,
        theme: parsed.preferences?.theme,
        fileName: file.name,
        stats: getAppDataStats(parsed.state),
      });
    } catch {
      const message = "Unable to read the selected backup file.";
      setRestoreError(message);
      toast.error(message);
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingRestore) return;
    const restored = onRestoreState(pendingRestore.state, pendingRestore.theme);
    if (restored) {
      setPendingRestore(null);
      setRestoreError("");
      toast.success("Backup restored successfully.");
    }
  };

  const handleConfirmClearAll = () => {
    setShowClearAllConfirm(false);
    onClearAllData();
    onClose();
  };

  return (
    <>
      {shouldRenderDrawer && (
        <div
          className="fixed inset-0 z-50 flex"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
        >
          <div
            ref={overlayRef}
            className="absolute inset-0 bg-black/50 touch-none"
            style={{ opacity: 0 }}
            onClick={onClose}
          />

          <aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation sidebar"
            className="relative z-10 flex h-full w-[78vw] max-w-[300px] flex-col border-r border-border bg-popover shadow-2xl safe-top safe-bottom"
            style={{
              transform: "translate3d(-100%, 0, 0)",
              willChange: "transform",
              backfaceVisibility: "hidden",
            }}
          >
            {currentView === "root" ? (
              <>
                {/* Sidebar Header */}

                {/* Sidebar Header */}
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4">

                  {/* Avatar + Greeting */}
                  <div
                    className="flex min-w-0 items-center gap-3"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="shrink-0 pointer-events-none">
                      <Avatar
                        name={userName}
                        avatar={state.userAvatar}
                        size="lg"
                        className="border-2 border-border/80 shadow-sm"
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-foreground">
                        Hi, {getFirstName(userName)} 👋
                      </p>
                    </div>
                  </div>

                  {/* Edit Profile + Close */}
                  <div className="flex shrink-0 items-center gap-2">

                    {/* Edit Profile */}
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpenProfile();
                      }}
                      aria-label="Edit profile"
                      className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2 text-emerald-500 transition-all hover:bg-emerald-500/20 active:scale-95"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>

                    {/* Close Sidebar */}
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Close navigation menu"
                      className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-700 shadow-sm transition-all hover:bg-red-500/20 active:scale-95 dark:text-red-400"
                    >
                      <X className="h-4 w-4" />
                    </button>

                  </div>
                </div>


                {/* Clickable Active Book Context */}
                <div className="px-3 pt-4 pb-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenBooks();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3 py-2.5 text-left transition-colors hover:bg-emerald-500/10 active:scale-[0.99]"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {activeBookName}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {membersCount} member{membersCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                </div>

                {/* Main Sidebar Navigation */}
                <nav className="app-scrollbar flex-1 space-y-2.5 overflow-y-auto px-3 py-2">
                  {/* Independent Transaction History Navigation Item */}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenHistory();
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card/70 px-3.5 py-3 text-left transition-colors hover:bg-muted/50 active:bg-muted"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sky-500/20 bg-sky-500/15 text-sky-600 dark:text-sky-400">
                      <ReceiptIndianRupee className="h-4 w-4" />
                    </div>
                    <span className="flex-1 text-sm font-medium text-foreground">
                      Transaction History
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>

                  <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card/70">
                    <button
                      type="button"
                      onClick={() => pushView("customization")}
                      className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-muted/50 active:bg-muted"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <Palette className="h-4 w-4" />
                      </div>
                      <span className="flex-1 text-sm font-medium text-foreground">
                        Customization
                      </span>
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                        {currentThemeLabel}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>

                    <button
                      type="button"
                      onClick={() => pushView("settings")}
                      className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-muted/50 active:bg-muted"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-indigo-500/20 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                        <Settings className="h-4 w-4" />
                      </div>
                      <span className="flex-1 text-sm font-medium text-foreground">
                        Settings
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>

                    <button
                      type="button"
                      onClick={() => pushView("about")}
                      className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-muted/50 active:bg-muted"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-500/20 bg-amber-500/15 text-amber-600 dark:text-amber-400">
                        <Info className="h-4 w-4" />
                      </div>
                      <span className="flex-1 text-sm font-medium text-foreground">
                        About
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </button>
                  </div>
                </nav>
              </>
            ) : (
              <>
                {/* Nested Sidebar View Header */}
                <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-3.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={popView}
                      aria-label="Back"
                      className="rounded-lg p-1.5 text-foreground transition-colors hover:bg-muted active:scale-95"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-foreground">
                        {VIEW_META[currentView].title}
                      </h2>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {VIEW_META[currentView].subtitle}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close navigation menu"
                    className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Nested Sidebar View Content */}
                <div className="app-scrollbar flex-1 overflow-y-auto px-3 py-3">
                  {currentView === "customization" && (
                    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background">
                      <button
                        type="button"
                        onClick={() => pushView("theme")}
                        className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-muted/40 active:bg-muted/60"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          {mounted && resolvedTheme === "dark" ? (
                            <Moon className="h-4 w-4" />
                          ) : (
                            <Sun className="h-4 w-4" />
                          )}
                        </div>
                        <span className="flex-1 text-sm font-medium text-foreground">
                          App Theme
                        </span>
                        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                          {currentThemeLabel}
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCategoryError("");
                          setNewCategoryName("");
                          setNewCategoryEmoji("");
                          pushView("categories");
                        }}
                        className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-muted/40 active:bg-muted/60"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-teal-500/20 bg-teal-500/15 text-teal-600 dark:text-teal-400">
                          <Tag className="h-4 w-4" />
                        </div>
                        <span className="flex-1 text-sm font-medium text-foreground">
                          Manage Categories
                        </span>
                        <span className="rounded-full bg-teal-500/10 px-2 py-0.5 text-[11px] font-medium text-teal-700 dark:text-teal-300">
                          {categories.length}
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </button>
                    </div>
                  )}

                  {currentView === "categories" && (
                    <div className="space-y-4">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const trimmed = newCategoryName.trim();
                          if (!trimmed) {
                            setCategoryError("Category name is required.");
                            return;
                          }
                          const created = onAddCategory(
                            trimmed,
                            newCategoryEmoji,
                          );
                          if (!created) {
                            setCategoryError(
                              `"${trimmed}" category already exists.`,
                            );
                            return;
                          }
                          setNewCategoryName("");
                          setNewCategoryEmoji("");
                          setCategoryError("");
                        }}
                        className="space-y-2.5 rounded-2xl border border-border bg-muted/20 p-3"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={newCategoryName}
                            onChange={(e) => {
                              setNewCategoryName(e.target.value);
                              setCategoryError("");
                            }}
                            placeholder="New category name..."
                            className="min-w-0 flex-1 rounded-xl border border-border bg-input px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                          />
                          <button
                            type="submit"
                            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground active:opacity-80"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add</span>
                          </button>
                        </div>
                        <CategoryEmojiInput
                          value={newCategoryEmoji}
                          onChange={(emoji) => {
                            setNewCategoryEmoji(emoji);
                            setCategoryError("");
                          }}
                        />
                        {categoryError && (
                          <p className="text-[11px] text-danger">
                            {categoryError}
                          </p>
                        )}
                      </form>

                      {categories.some((c) => c.isCustom) && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Custom Categories
                          </p>
                          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background">
                            {categories
                              .filter((c) => c.isCustom)
                              .map((cat) => (
                                <div
                                  key={cat.id}
                                  className="flex items-center justify-between gap-2 px-3 py-2.5"
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    {cat.icon && (
                                      <span className="text-sm">{cat.icon}</span>
                                    )}
                                    <span className="truncate text-xs font-medium text-foreground">
                                      {cat.label}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setCategoryToDelete(cat)}
                                    aria-label={`Delete ${cat.label} category`}
                                    className="rounded-lg p-1.5 text-danger transition-colors hover:bg-danger/10"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Default Categories
                        </p>
                        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background">
                          {categories
                            .filter((c) => !c.isCustom)
                            .map((cat) => (
                              <div
                                key={cat.id}
                                className="flex items-center justify-between gap-2 px-3 py-2"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  {cat.icon && (
                                    <span className="text-sm">{cat.icon}</span>
                                  )}
                                  <span className="truncate text-xs font-medium text-foreground">
                                    {cat.label}
                                  </span>
                                </div>
                                {cat.id === "other" ? (
                                  <span className="text-[10px] font-medium text-muted-foreground">
                                    Permanent
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setCategoryToDelete(cat)}
                                    aria-label={`Delete ${cat.label} category`}
                                    className="rounded-lg p-1.5 text-danger transition-colors hover:bg-danger/10"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {currentView === "theme" && (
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
                            }}
                            className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors ${isSelected
                              ? "border-emerald-500/40 bg-emerald-500/10"
                              : "border-border bg-background hover:bg-muted/40"
                              }`}
                          >
                            <div className="flex items-center gap-3">
                              <Icon
                                className={`h-4 w-4 ${option.id === "light"
                                  ? "text-amber-500"
                                  : "text-indigo-500 dark:text-indigo-400"
                                  }`}
                              />
                              <span className="text-sm font-medium text-foreground">
                                {option.label}
                              </span>
                            </div>
                            {isSelected && (
                              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {currentView === "settings" && (
                    <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background">
                      <button
                        type="button"
                        onClick={() => pushView("backup")}
                        className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-muted/40 active:bg-muted/60"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sky-500/20 bg-sky-500/15 text-sky-600 dark:text-sky-400">
                          <Download className="h-4 w-4" />
                        </div>
                        <span className="flex-1 text-sm font-medium text-foreground">
                          Backup &amp; Restore
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </button>

                      <button
                        type="button"
                        onClick={() => pushView("storage")}
                        className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-muted/40 active:bg-muted/60"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-indigo-500/20 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                          <HardDrive className="h-4 w-4" />
                        </div>
                        <span className="flex-1 text-sm font-medium text-foreground">
                          Manage Storage
                        </span>
                        <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-700 tabular-nums dark:text-indigo-300">
                          {storageSizeLabel}
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                      </button>
                    </div>
                  )}

                  {currentView === "backup" && (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-sky-500/20 bg-sky-500/5 px-3.5 py-3">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-sky-700 dark:text-sky-300">
                          Current Ledger Snapshot
                        </p>
                        <p className="mt-1 text-xs font-medium text-foreground">
                          {stats.booksCount} book
                          {stats.booksCount === 1 ? "" : "s"} ·{" "}
                          {stats.membersCount} member
                          {stats.membersCount === 1 ? "" : "s"} ·{" "}
                          {stats.transactionsCount} transaction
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
                        className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background px-3.5 py-3 text-left transition-colors hover:border-emerald-500/30 hover:bg-emerald-500/5 active:scale-[0.99]"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                          <Download className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-foreground">
                            Create Backup
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Download all books, members, transactions &amp;
                            theme (.json)
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex w-full items-center gap-3 rounded-2xl border border-border bg-background px-3.5 py-3 text-left transition-colors hover:border-indigo-500/30 hover:bg-indigo-500/5 active:scale-[0.99]"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                          <Upload className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-foreground">
                            Restore Backup
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            Select a previously exported backup file (.json)
                          </p>
                        </div>
                      </button>
                    </div>
                  )}

                  {currentView === "storage" && (
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                            Local Data Used
                          </span>
                          <span className="font-mono text-sm font-bold text-indigo-700 tabular-nums dark:text-indigo-300">
                            {storageSizeLabel}
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-indigo-500/15 pt-3 text-center">
                          <div>
                            <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                              {stats.booksCount}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              Books
                            </p>
                          </div>
                          <div>
                            <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                              {stats.membersCount}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              Members
                            </p>
                          </div>
                          <div>
                            <p className="font-mono text-sm font-bold text-foreground tabular-nums">
                              {stats.transactionsCount}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              Txns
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
                  )}

                  {currentView === "about" && (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-semibold text-foreground">
                              Hisaab Kitaab
                            </h3>
                            <span className="mt-1 inline-block rounded-full border border-amber-500/25 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                              Version {APP_VERSION}
                            </span>
                          </div>
                          <Image
                            src="/icon-192.png"
                            alt="Hisaab Kitaab"
                            width={36}
                            height={36}
                            className="h-9 w-9 shrink-0 rounded-xl object-contain"
                          />
                        </div>
                        <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                          A personal and group expense management application
                          for tracking money, transactions and settlements.
                        </p>
                      </div>

                      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-background">
                        <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                          <span className="text-muted-foreground">
                            Developer
                          </span>
                          <span className="font-medium text-foreground">
                            Saksham Jain
                          </span>
                        </div>
                        <div className="px-3.5 py-2.5 text-center">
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
                  )}
                </div>
              </>
            )}

            <div className="border-t border-border px-4 py-3 text-center">
              <p className="text-xs font-medium tracking-wide text-muted-foreground">
                Hisaab tight, tension light! 😎
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleBackupFileSelected}
              className="hidden"
            />
          </aside>
        </div>
      )}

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
              will replace your current application data.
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

      {/* Delete Category Confirmation Dialog */}
      {categoryDeleteTransition.isMounted && categoryToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/55"
            style={{
              opacity: categoryDeleteTransition.isVisible ? 1 : 0,
              transition: "opacity 140ms ease",
            }}
            onClick={() => setCategoryToDelete(null)}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
            className="relative w-full max-w-sm rounded-2xl border border-border bg-popover p-5 shadow-2xl"
            style={{
              transform: `translate3d(0, ${categoryDeleteTransition.isVisible ? 0 : 10}px, 0)`,
              opacity: categoryDeleteTransition.isVisible ? 1 : 0.98,
              transition:
                "transform 180ms cubic-bezier(0.22,1,0.36,1), opacity 140ms ease",
            }}
          >
            <h3 id="delete-category-title" className="mb-2 text-lg font-semibold">
              Delete Category?
            </h3>
            <p className="mb-5 text-sm text-muted-foreground">
              Remove{" "}
              <span className="font-medium text-foreground">
                {categoryToDelete.icon} {categoryToDelete.label}
              </span>{" "}
              from category selection? Existing transactions using this category
              will remain intact.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                className="flex-1 rounded-lg bg-muted py-2.5 text-sm font-medium text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCategory(categoryToDelete.id);
                  setCategoryToDelete(null);
                }}
                className="flex-1 rounded-lg bg-danger py-2.5 text-sm font-semibold text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Category Confirmation Dialog */}
      {categoryDeleteTransition.isMounted && categoryToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/55"
            style={{
              opacity: categoryDeleteTransition.isVisible ? 1 : 0,
              transition: "opacity 140ms ease",
            }}
            onClick={() => setCategoryToDelete(null)}
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-category-title"
            className="relative w-full max-w-sm rounded-2xl border border-border bg-popover p-5 shadow-2xl"
            style={{
              transform: `translate3d(0, ${categoryDeleteTransition.isVisible ? 0 : 10}px, 0)`,
              opacity: categoryDeleteTransition.isVisible ? 1 : 0.98,
              transition:
                "transform 180ms cubic-bezier(0.22,1,0.36,1), opacity 140ms ease",
            }}
          >
            <h3 id="delete-category-title" className="mb-2 text-lg font-semibold">
              Delete Category?
            </h3>
            <p className="mb-5 text-sm text-muted-foreground">
              Remove{" "}
              <span className="font-medium text-foreground">
                {categoryToDelete.icon} {categoryToDelete.label}
              </span>{" "}
              from category selection? Existing transactions using this category
              will remain intact.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                className="flex-1 rounded-lg bg-muted py-2.5 text-sm font-medium text-foreground"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCategory(categoryToDelete.id);
                  setCategoryToDelete(null);
                }}
                className="flex-1 rounded-lg bg-danger py-2.5 text-sm font-semibold text-white"
              >
                Delete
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
    </>
  );
}
