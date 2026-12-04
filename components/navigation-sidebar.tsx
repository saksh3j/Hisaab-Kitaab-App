"use client";

import { useEffect, useRef } from "react";
import { BookOpen, ChevronRight, Settings, X } from "lucide-react";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";

interface NavigationSidebarProps {
  isOpen: boolean;
  userName: string;
  activeBookName: string;
  membersCount: number;
  edgeDragOffset: number | null;
  onClose: () => void;
  onOpenSettings: () => void;
}

const DRAWER_MAX_WIDTH = 300;
const CLOSE_THRESHOLD = 85;
const CLOSE_VELOCITY = 0.45;

export function NavigationSidebar({
  isOpen,
  userName,
  activeBookName,
  membersCount,
  edgeDragOffset,
  onClose,
  onOpenSettings,
}: NavigationSidebarProps) {
  useBackHandler(isOpen, onClose);
  const transition = useModalTransition(isOpen, 240);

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
  const shouldRender = transition.isMounted || isEdgePreview;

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

  if (!shouldRender) return null;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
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
    if (!isTracking.current || !isOpen) return;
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

    const clamped = Math.min(0, Math.max(-DRAWER_MAX_WIDTH, deltaX));
    currentOffset.current = clamped;

    const now = performance.now();
    const dt = Math.max(now - lastTime.current, 1);
    velocity.current = (touch.clientX - lastX.current) / dt;
    lastX.current = touch.clientX;
    lastTime.current = now;

    if (panelRef.current && overlayRef.current) {
      panelRef.current.style.transition = "none";
      overlayRef.current.style.transition = "none";
      panelRef.current.style.transform = `translate3d(${clamped}px, 0, 0)`;
      overlayRef.current.style.opacity = String(
        Math.max(0, 1 + clamped / DRAWER_MAX_WIDTH),
      );
    }
  };

  const handleTouchEnd = () => {
    if (!isTracking.current) return;
    isTracking.current = false;

    if (!isHorizontalDrag.current) return;
    isHorizontalDrag.current = false;

    const shouldClose =
      currentOffset.current <= -CLOSE_THRESHOLD ||
      velocity.current <= -CLOSE_VELOCITY;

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

  return (
    <div
      className="fixed inset-0 z-50 flex"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      <div
        ref={overlayRef}
        className="absolute inset-0 bg-black/50"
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
        {/* Sidebar Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-xs font-black tracking-[0.22em] text-primary-foreground shadow-sm">
              HK
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-foreground">
                Hisaab Kitaab
              </p>
              <p className="truncate text-xs text-muted-foreground">
                Hi, {userName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Active Book Context */}
        <div className="px-3 pt-4 pb-2">
          <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5">
            <BookOpen className="h-4 w-4 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {activeBookName}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {membersCount} member{membersCount === 1 ? "" : "s"}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-2 space-y-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-muted/60 active:bg-muted"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
              <Settings className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">Settings</p>
              <p className="text-[11px] text-muted-foreground">
                Theme, backup, storage &amp; about
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </nav>

        <div className="border-t border-border px-4 py-3">
          <p className="text-[11px] text-muted-foreground">
            Offline-first personal ledger
          </p>
        </div>
      </aside>
    </div>
  );
}
