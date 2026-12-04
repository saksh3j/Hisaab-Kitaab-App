"use client";

import { useState, useMemo, useRef } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { AvatarData } from "@/lib/avatar";
import {
  Member,
  Book,
  AppState,
  CategoryItem,
  ThemePreference,
  TransactionCategory,
  TransactionSplit,
  calculateBalance,
  formatCurrency,
  formatSignedCurrency,
} from "@/lib/store";
import { MemberCard } from "./member-card";
import { AddMemberModal } from "./add-member-modal";
import { AddTransactionModal } from "./add-transaction-modal";
import { NavigationSidebar } from "./navigation-sidebar";
import { ProfileModal } from "./profile-modal";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";
import {
  Search,
  UserPlus,
  Users,
  Wallet,
  ShoppingBag,
  BookOpen,
  Menu,
  Pencil,
  Trash2,
  X,
  Check,
} from "lucide-react";

interface HomePageProps {
  state: AppState;
  activeBook: Book;
  userName: string;
  categories: CategoryItem[];
  onSelectMember: (member: Member) => void;
  onAddMember: (name: string, email?: string, avatar?: AvatarData) => void;
  onAddTransaction: (
    type: "lena" | "dena",
    amount: number,
    description: string,
    splits: TransactionSplit[],
    category?: TransactionCategory,
  ) => void;
  onAddBook: (name: string) => void;
  onSwitchBook: (bookId: string) => void;
  onRenameBook: (bookId: string, name: string) => void;
  onDeleteBook: (bookId: string) => void;
  onUpdateUserProfile: (name: string, avatar?: AvatarData) => void;
  onAddCategory: (label: string, icon?: string) => CategoryItem | null;
  onDeleteCategory: (categoryId: string) => boolean;
  onOpenHistory: () => void;
  onRestoreState: (
    restoredState: AppState,
    restoredTheme?: ThemePreference,
  ) => boolean;
  onClearAllData: () => void;
}

export function HomePage({
  state,
  activeBook,
  userName,
  categories,
  onSelectMember,
  onAddMember,
  onAddTransaction,
  onAddBook,
  onSwitchBook,
  onRenameBook,
  onDeleteBook,
  onUpdateUserProfile,
  onAddCategory,
  onDeleteCategory,
  onOpenHistory,
  onRestoreState,
  onClearAllData,
}: HomePageProps) {
  const [search, setSearch] = useState("");
  const [showAddMember, setShowAddMember] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [transactionMode, setTransactionMode] = useState<
    "payment" | "expense" | null
  >(null);
  const [showBooks, setShowBooks] = useState(false);
  const [newBookName, setNewBookName] = useState("");
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [editingBookName, setEditingBookName] = useState("");
  const [bookToDelete, setBookToDelete] = useState<Book | null>(null);
  const [showSidebar, setShowSidebar] = useState(false);
  const [edgeDragOffset, setEdgeDragOffset] = useState<number | null>(null);
  const edgeSwipeActive = useRef(false);
  const edgeSwipeStartX = useRef(0);
  const edgeSwipeStartY = useRef(0);
  const edgeSwipeLastX = useRef(0);
  const edgeSwipeLastTime = useRef(0);
  const edgeSwipeVelocity = useRef(0);

  useBackHandler(showBooks, () => setShowBooks(false));
  useBackHandler(bookToDelete !== null, () => setBookToDelete(null));
  const booksTransition = useModalTransition(showBooks, 220);
  const bookDeleteTransition = useModalTransition(bookToDelete !== null, 180);
  const swipe = useSwipeToClose({
    isOpen: showBooks,
    onClose: () => setShowBooks(false),
    resetDelay: 0,
  });

  const handleEdgeTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (
      showSidebar ||
      showProfileModal ||
      showBooks ||
      showAddMember ||
      transactionMode !== null ||
      e.touches.length !== 1
    ) {
      return;
    }
    const touch = e.touches[0];
    if (touch.clientX > 32) return;

    edgeSwipeActive.current = true;
    edgeSwipeStartX.current = touch.clientX;
    edgeSwipeStartY.current = touch.clientY;
    edgeSwipeLastX.current = touch.clientX;
    edgeSwipeLastTime.current = performance.now();
    edgeSwipeVelocity.current = 0;
  };

  const handleEdgeTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!edgeSwipeActive.current) return;
    const touch = e.touches[0];
    const deltaX = touch.clientX - edgeSwipeStartX.current;
    const deltaY = touch.clientY - edgeSwipeStartY.current;

    if (edgeDragOffset === null) {
      if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) return;
      if (Math.abs(deltaY) > Math.abs(deltaX) || deltaX <= 0) {
        edgeSwipeActive.current = false;
        return;
      }
    }

    const now = performance.now();
    const dt = Math.max(now - edgeSwipeLastTime.current, 1);
    edgeSwipeVelocity.current = (touch.clientX - edgeSwipeLastX.current) / dt;
    edgeSwipeLastX.current = touch.clientX;
    edgeSwipeLastTime.current = now;
    setEdgeDragOffset(Math.max(0, deltaX));
  };

  const handleEdgeTouchEnd = () => {
    if (!edgeSwipeActive.current) return;
    edgeSwipeActive.current = false;

    const shouldOpen =
      (edgeDragOffset ?? 0) >= 65 || edgeSwipeVelocity.current >= 0.4;
    setEdgeDragOffset(null);
    if (shouldOpen) {
      setShowSidebar(true);
    }
  };

  const members = activeBook.members;

  const filteredMembers = useMemo(() => {
    if (!search.trim()) return members;
    const s = search.toLowerCase();
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(s) ||
        m.email?.toLowerCase().includes(s),
    );
  }, [members, search]);

  const totals = useMemo(() => {
    let lena = 0,
      dena = 0;
    members.forEach((m) => {
      const b = calculateBalance(m);
      if (b > 0) lena += b;
      else dena += Math.abs(b);
    });
    return { lena, dena, net: lena - dena };
  }, [members]);

  const handleAddBook = () => {
    if (!newBookName.trim()) {
      toast.error("Book name is required.");
      return;
    }
    onAddBook(newBookName.trim());
    setNewBookName("");
  };

  const handleRenameBook = (bookId: string) => {
    if (!editingBookName.trim()) {
      toast.error("Book name cannot be empty.");
      return;
    }
    onRenameBook(bookId, editingBookName.trim());
    setEditingBookId(null);
  };

  const booksOverlayStyle: React.CSSProperties = {
    opacity: booksTransition.isVisible ? swipe.overlayOpacity : 0,
    transition: swipe.isDragging
      ? "none"
      : "opacity 160ms ease",
  };

  const booksPanelStyle: React.CSSProperties = {
    transform: `translate3d(0, ${swipe.dragOffset + (booksTransition.isVisible ? 0 : 18)}px, 0)`,
    opacity: booksTransition.isVisible ? 1 : 0.98,
    transition: swipe.isDragging
      ? "none"
      : "transform 220ms cubic-bezier(0.22,1,0.36,1), opacity 180ms ease",
    willChange: "transform, opacity",
    backfaceVisibility: "hidden",
  };

  const bookDeleteOverlayStyle: React.CSSProperties = {
    opacity: bookDeleteTransition.isVisible ? 1 : 0,
    transition: "opacity 140ms ease",
  };

  const bookDeleteDialogStyle: React.CSSProperties = {
    transform: `translate3d(0, ${bookDeleteTransition.isVisible ? 0 : 10}px, 0)`,
    opacity: bookDeleteTransition.isVisible ? 1 : 0.98,
    transition: "transform 180ms cubic-bezier(0.22,1,0.36,1), opacity 140ms ease",
    willChange: "transform, opacity",
    backfaceVisibility: "hidden",
  };

  return (
    <div
      className="min-h-screen bg-background flex flex-col"
      onTouchStart={handleEdgeTouchStart}
      onTouchMove={handleEdgeTouchMove}
      onTouchEnd={handleEdgeTouchEnd}
      onTouchCancel={handleEdgeTouchEnd}
    >
      {/* Header */}
      <header className="bg-background border-b border-border">
        {/* Top Branded Header Bar */}
        <div className="safe-top border-b border-emerald-600/15 bg-gradient-to-r from-card via-emerald-50/75 to-emerald-100/45 dark:border-emerald-500/15 dark:from-[#141615] dark:via-[#111d17] dark:to-[#0c261b]">
          <div className="flex items-center gap-3 px-4 py-3">
            <button
              type="button"
              onClick={() => setShowSidebar(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-background/80 text-foreground shadow-sm transition-all hover:bg-muted active:scale-95 dark:border-emerald-500/20 dark:bg-emerald-950/50"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-2.5">
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
                  Hisaab Kitaab
                </h1>
                <p className="truncate text-[11px] font-medium text-emerald-700/85 dark:text-emerald-300/80">
                  Your hisaab, sorted. ✨
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 pt-3 pb-3 space-y-3">
          {/* Transaction Quick Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setTransactionMode("payment")}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-success/10 border border-success/20 text-success hover:bg-success/15 active:scale-[0.98] transition-all group"
            >
              <Wallet className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold">Payment</span>
            </button>
            <button
              onClick={() => setTransactionMode("expense")}
              className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-danger/10 border border-danger/20 text-danger hover:bg-danger/15 active:scale-[0.98] transition-all group"
            >
              <ShoppingBag className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-bold">Expense</span>
            </button>
          </div>

          {/* Search Members + Compact Add Member */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0 group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search members..."
                className="w-full pl-9 pr-3 py-2 bg-muted/50 border border-transparent rounded-xl text-xs font-medium placeholder:text-muted-foreground/60 focus:outline-none focus:bg-muted focus:border-border transition-all"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddMember(true)}
              aria-label="Add member"
              title="Add member"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-500/20 bg-sky-500/15 text-sky-600 transition-colors hover:bg-sky-500/20 active:scale-95 dark:text-sky-400"
            >
              <UserPlus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Summary strip - Compact */}
      <div className="px-4 py-2 grid grid-cols-3 gap-2 border-b border-border bg-muted/20">
        <div className="text-center">
          <p className="text-[9px] text-muted-foreground mb-0.5 uppercase tracking-wider">
            Lena
          </p>
          <p className="text-xs font-bold text-success font-mono tabular-nums">
            {formatCurrency(totals.lena)}
          </p>
        </div>
        <div className="text-center">
          <p className="text-[9px] text-muted-foreground mb-0.5 uppercase tracking-wider">
            Dena
          </p>
          <p className="text-xs font-bold text-danger font-mono tabular-nums">
            {formatCurrency(totals.dena)}
          </p>
        </div>
        <div className="text-center">
          <p className="text-[9px] text-muted-foreground mb-0.5 uppercase tracking-wider">
            Net
          </p>
          <p
            className={`text-xs font-bold font-mono tabular-nums ${totals.net >= 0 ? "text-success" : "text-danger"}`}
          >
            {formatSignedCurrency(totals.net)}
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 py-3">
        {filteredMembers.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6 text-muted-foreground" />
            </div>
            {members.length === 0 ? (
              <>
                <p className="text-sm font-medium mb-1">No members yet</p>
                <p className="text-xs text-muted-foreground mb-4">
                  Add someone to start
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddMember(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-500/20 bg-sky-500/15 px-4 py-2 text-sm font-semibold text-sky-600 transition-colors hover:bg-sky-500/20 active:scale-95 dark:text-sky-400"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Add Member</span>
                </button>
              </>
            ) : (
              <>
                <p className="text-sm font-medium mb-1">No results</p>
                <p className="text-xs text-muted-foreground">
                  Nothing matches &quot;{search}&quot;
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredMembers
              .sort(
                (a, b) =>
                  Math.abs(calculateBalance(b)) -
                  Math.abs(calculateBalance(a)),
              )
              .map((member) => (
                <MemberCard
                  key={member.id}
                  member={member}
                  onClick={() => onSelectMember(member)}
                />
              ))}
          </div>
        )}
      </div>

      {/* ── Books Drawer ────────────────────────────────────── */}
      {booksTransition.isMounted && (
        <div className="fixed inset-0 z-50 flex items-end">
          <div
            className="absolute inset-0 bg-black/40 transition-opacity"
            style={booksOverlayStyle}
            onClick={() => setShowBooks(false)}
          />
          <div
            className="relative flex max-h-[80vh] w-full flex-col overflow-hidden rounded-t-2xl bg-popover shadow-2xl safe-bottom"
            style={booksPanelStyle}
          >
            {/* Drag handle pill */}
            <div
              className="flex justify-center pt-3 pb-1 shrink-0 cursor-grab active:cursor-grabbing touch-none"
              {...swipe.dragHandlers}
            >
              <div className="w-10 h-1 rounded-full bg-border" />
            </div>

            <div
              className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-border"
              {...swipe.dragHandlers}
            >
              <h2 className="text-base font-semibold">My Hisaab Books</h2>
              <button
                onClick={() => setShowBooks(false)}
                className="p-1.5 rounded-lg hover:bg-muted"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1.5">
              {state.books.map((book) => (
                <div
                  key={book.id}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-colors ${book.id === state.activeBookId
                    ? "bg-foreground/5 border-foreground/20"
                    : "border-border"
                    }`}
                >
                  {editingBookId === book.id ? (
                    <>
                      <input
                        autoFocus
                        value={editingBookName}
                        onChange={(e) => setEditingBookName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleRenameBook(book.id);
                          if (e.key === "Escape") setEditingBookId(null);
                        }}
                        className="flex-1 bg-input border border-border rounded-lg px-2.5 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                      <button
                        onClick={() => handleRenameBook(book.id)}
                        className="p-1.5 rounded-lg hover:bg-muted text-success"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingBookId(null)}
                        className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="flex-1 flex items-center gap-2 text-left"
                        onClick={() => {
                          onSwitchBook(book.id);
                          setShowBooks(false);
                        }}
                      >
                        <BookOpen className="w-4 h-4 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {book.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {book.members.length} member
                            {book.members.length !== 1 ? "s" : ""}
                          </p>
                        </div>
                        {book.id === state.activeBookId && (
                          <span className="ml-auto text-[10px] bg-foreground text-background px-1.5 py-0.5 rounded-full">
                            Active
                          </span>
                        )}
                      </button>
                      <button
                        onClick={() => {
                          setEditingBookId(book.id);
                          setEditingBookName(book.name);
                        }}
                        className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {state.books.length > 1 && (
                        <button
                          onClick={() => setBookToDelete(book)}
                          className="p-1.5 rounded-lg hover:bg-muted text-danger"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* New book input */}
            <div className="px-4 pb-4 pt-2 border-t border-border">
              <div className="flex gap-2">
                <input
                  value={newBookName}
                  onChange={(e) => setNewBookName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddBook()}
                  placeholder="New book (e.g. Trip Goa)"
                  className="flex-1 px-3 py-2.5 bg-input border border-border rounded-xl text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
                <button
                  onClick={handleAddBook}
                  disabled={!newBookName.trim()}
                  className="px-4 py-2.5 bg-foreground text-background rounded-xl text-sm font-medium disabled:opacity-40"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {bookDeleteTransition.isMounted && bookToDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            style={bookDeleteOverlayStyle}
            onClick={() => setBookToDelete(null)}
          />
          <div
            className="relative w-full max-w-sm rounded-2xl bg-popover p-5 shadow-2xl"
            style={bookDeleteDialogStyle}
          >
            <h3 className="mb-2 text-lg font-semibold">Delete Book?</h3>
            <p className="mb-5 text-sm text-muted-foreground">
              This permanently removes {bookToDelete.name}, every member, and
              all transaction history in it. You can undo immediately after
              deleting.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setBookToDelete(null)}
                className="flex-1 rounded-lg bg-muted py-2.5 font-medium text-foreground"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDeleteBook(bookToDelete.id);
                  setBookToDelete(null);
                  setShowBooks(false);
                }}
                className="flex-1 rounded-lg bg-danger py-2.5 font-medium text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <AddMemberModal
        isOpen={showAddMember}
        members={members}
        onClose={() => setShowAddMember(false)}
        onAdd={onAddMember}
      />
      <AddTransactionModal
        isOpen={transactionMode !== null}
        members={members}
        categories={categories}
        currentUserName={userName}
        currentUserAvatar={state.userAvatar}
        mode={transactionMode}
        onClose={() => setTransactionMode(null)}
        onAdd={onAddTransaction}
        onAddCategory={onAddCategory}
      />
      <ProfileModal
        isOpen={showProfileModal}
        initialName={userName}
        initialAvatar={state.userAvatar}
        onClose={() => setShowProfileModal(false)}
        onSave={onUpdateUserProfile}
      />
      <NavigationSidebar
        isOpen={showSidebar}
        state={state}
        userName={userName}
        activeBookName={activeBook.name}
        membersCount={members.length}
        categories={categories}
        edgeDragOffset={edgeDragOffset}
        onClose={() => setShowSidebar(false)}
        onOpenBooks={() => setShowBooks(true)}
        onOpenHistory={onOpenHistory}
        onOpenProfile={() => setShowProfileModal(true)}
        onAddCategory={onAddCategory}
        onDeleteCategory={onDeleteCategory}
        onRestoreState={onRestoreState}
        onClearAllData={onClearAllData}
      />
    </div>
  );
}
