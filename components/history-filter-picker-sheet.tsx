"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Search, Tag, Users, X } from "lucide-react";
import { CategoryItem, Member } from "@/lib/store";
import { Avatar } from "@/components/avatar";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";

interface HistoryFilterPickerSheetProps {
  isOpen: boolean;
  mode: "member" | "category" | null;
  members: Member[];
  categories: CategoryItem[];
  memberCounts?: Map<string, number>;
  categoryCounts?: Map<string, number>;
  totalCount: number;
  selectedMemberId: string;
  selectedCategoryId: string;
  onSelectMember: (memberId: string) => void;
  onSelectCategory: (categoryId: string) => void;
  onClose: () => void;
}

export function HistoryFilterPickerSheet({
  isOpen,
  mode,
  members,
  categories,
  memberCounts,
  categoryCounts,
  totalCount,
  selectedMemberId,
  selectedCategoryId,
  onSelectMember,
  onSelectCategory,
  onClose,
}: HistoryFilterPickerSheetProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const lastModeRef = useRef<"member" | "category">(mode ?? "member");
  if (mode !== null) {
    lastModeRef.current = mode;
  }
  const activeMode = mode ?? lastModeRef.current;

  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useBackHandler(isOpen, onClose);
  const transition = useModalTransition(isOpen, 220);
  const swipe = useSwipeToClose({
    isOpen,
    onClose,
    panelRef,
    overlayRef,
  });
  const { consumeDismissedBySwipe } = swipe;

  useEffect(() => {
    if (isOpen) {
      setSearchQuery("");
    }
  }, [isOpen, activeMode]);

  useEffect(() => {
    if (!transition.isMounted) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [transition.isMounted]);

  const initialOverlayStyle = useMemo<React.CSSProperties>(
    () => ({ opacity: 0 }),
    [],
  );
  const initialPanelStyle = useMemo<React.CSSProperties>(
    () => ({
      transform: "translate3d(0, 40px, 0)",
      opacity: 0,
      willChange: "transform, opacity",
      backfaceVisibility: "hidden",
    }),
    [],
  );

  useEffect(() => {
    if (!transition.isMounted) return;
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    if (!panel || !overlay) return;

    if (transition.isVisible) {
      overlay.style.transition = "opacity 180ms ease";
      overlay.style.opacity = "1";
      panel.style.transition =
        "transform 220ms cubic-bezier(0.22,1,0.36,1), opacity 180ms ease";
      panel.style.transform = "translate3d(0, 0, 0)";
      panel.style.opacity = "1";
      return;
    }

    if (consumeDismissedBySwipe()) return;

    overlay.style.transition = "opacity 160ms ease";
    overlay.style.opacity = "0";
    panel.style.transition =
      "transform 200ms cubic-bezier(0.22,1,0.36,1), opacity 160ms ease";
    panel.style.transform = "translate3d(0, 40px, 0)";
    panel.style.opacity = "0";
  }, [consumeDismissedBySwipe, transition.isMounted, transition.isVisible]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (member) =>
        member.name.toLowerCase().includes(q) ||
        member.email?.toLowerCase().includes(q),
    );
  }, [members, searchQuery]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((cat) =>
      cat.label.toLowerCase().includes(q),
    );
  }, [categories, searchQuery]);

  if (!transition.isMounted) return null;

  const isMemberMode = activeMode === "member";
  const showSearch = isMemberMode ? members.length > 4 : categories.length > 8;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      onTouchCancel={(e) => e.stopPropagation()}
    >
      <div
        ref={overlayRef}
        className="absolute inset-0 bg-black/45 touch-none"
        style={initialOverlayStyle}
        onClick={() => {
          if (isOpen) onClose();
        }}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={isMemberMode ? "Select Member" : "Select Category"}
        className="surface-glass relative flex max-h-[82vh] max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-border/70 shadow-2xl safe-bottom sm:max-w-sm sm:rounded-2xl"
        style={initialPanelStyle}
      >
        <div
          className="flex shrink-0 cursor-grab justify-center pt-3 pb-1 active:cursor-grabbing touch-none sm:hidden"
          {...swipe.dragHandlers}
        >
          <div className="h-1 w-10 rounded-full bg-border" />
        </div>

        <div
          className="flex shrink-0 items-center justify-between border-b border-border px-4 pt-3.5 pb-3 touch-none"
          {...swipe.dragHandlers}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                isMemberMode
                  ? "border-cyan/25 bg-cyan/15 text-cyan"
                  : "border-primary/25 bg-primary/15 text-primary"
              }`}
            >
              {isMemberMode ? (
                <Users className="h-4 w-4" />
              ) : (
                <Tag className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-foreground">
                {isMemberMode ? "Filter by Member" : "Filter by Category"}
              </h2>
              <p className="truncate text-xs text-muted-foreground">
                {isMemberMode
                  ? "Choose a member or show all"
                  : "Choose a category or show all"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onTouchStart={(e) => e.stopPropagation()}
            onClick={onClose}
            aria-label="Close filter picker"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {showSearch && (
          <div className="shrink-0 border-b border-border/70 px-4 py-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isMemberMode ? "Search members..." : "Search categories..."
                }
                className="w-full rounded-xl border border-border bg-input py-2 pr-8 pl-9 text-xs font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="app-scrollbar overscroll-contain flex-1 space-y-1.5 overflow-y-auto px-4 py-3.5">
          {isMemberMode ? (
            <>
              <button
                type="button"
                onClick={() => {
                  onSelectMember("all");
                  onClose();
                }}
                className={`flex min-h-[54px] w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                  selectedMemberId === "all"
                    ? "border-cyan/45 bg-cyan/12"
                    : "border-border bg-background hover:bg-muted/40"
                }`}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cyan/25 bg-cyan/15 text-cyan">
                  <Users className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    All Members
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {totalCount} transaction{totalCount === 1 ? "" : "s"}
                  </p>
                </div>
                {selectedMemberId === "all" && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan text-white dark:text-[#10131C]">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>

              {filteredMembers.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No members match &quot;{searchQuery}&quot;
                </p>
              ) : (
                filteredMembers.map((member) => {
                  const selected = selectedMemberId === member.id;
                  const count = memberCounts?.get(member.id) ?? 0;

                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => {
                        onSelectMember(member.id);
                        onClose();
                      }}
                      className={`flex min-h-[54px] w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                        selected
                          ? "border-cyan/45 bg-cyan/12"
                          : "border-border bg-background hover:bg-muted/40"
                      }`}
                    >
                      <Avatar
                        name={member.name}
                        avatar={member.avatar}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {member.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {count} transaction{count === 1 ? "" : "s"}
                        </p>
                      </div>
                      {selected && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan text-white dark:text-[#10131C]">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  onSelectCategory("all");
                  onClose();
                }}
                className={`flex min-h-[54px] w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                  selectedCategoryId === "all"
                    ? "border-primary/45 bg-primary/12"
                    : "border-border bg-background hover:bg-muted/40"
                }`}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/15 text-primary">
                  <Tag className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    All Categories
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {totalCount} transaction{totalCount === 1 ? "" : "s"}
                  </p>
                </div>
                {selectedCategoryId === "all" && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>

              {filteredCategories.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No categories match &quot;{searchQuery}&quot;
                </p>
              ) : (
                filteredCategories.map((cat) => {
                  const selected = selectedCategoryId === cat.id;
                  const count = categoryCounts?.get(cat.id) ?? 0;

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat.id);
                        onClose();
                      }}
                      className={`flex min-h-[54px] w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                        selected
                          ? "border-primary/45 bg-primary/12"
                          : "border-border bg-background hover:bg-muted/40"
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm ${cat.color}`}
                      >
                        {cat.icon ? cat.icon : <Tag className="h-3.5 w-3.5" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {cat.label}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {count} transaction{count === 1 ? "" : "s"}
                        </p>
                      </div>
                      {selected && (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
