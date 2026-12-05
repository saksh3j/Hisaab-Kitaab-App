"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { AvatarData } from "@/lib/avatar";
import { Member } from "@/lib/store";
import { AvatarPicker } from "@/components/avatar-picker";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";

interface AddMemberModalProps {
  isOpen: boolean;
  members: Member[];
  onClose: () => void;
  onAdd: (name: string, email?: string, avatar?: AvatarData) => void;
  mode?: "add" | "edit";
  initialName?: string;
  initialEmail?: string;
  initialAvatar?: AvatarData;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AddMemberModal({
  isOpen,
  members,
  onClose,
  onAdd,
  mode = "add",
  initialName = "",
  initialEmail = "",
  initialAvatar,
}: AddMemberModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [avatar, setAvatar] = useState<AvatarData | undefined>(initialAvatar);
  const [error, setError] = useState("");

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
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [transition.isMounted]);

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

  useEffect(() => {
    if (isOpen) {
      setName(mode === "edit" ? initialName : "");
      setEmail(mode === "edit" ? initialEmail : "");
      setAvatar(mode === "edit" ? initialAvatar : undefined);
      setError("");
    }
  }, [isOpen, mode, initialName, initialEmail, initialAvatar]);

  if (!transition.isMounted) return null;

  const handleNameChange = (val: string) => {
    // Auto-capitalize first letter
    const capitalized = val.charAt(0).toUpperCase() + val.slice(1);
    setName(capitalized);
    setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      const message = "Name is required";
      setError(message);
      toast.error(message);
      return;
    }

    // Check for duplicate (case-insensitive) ignoring self if editing
    const exists = members.some((m) => {
      if (mode === "edit" && m.name.toLowerCase() === initialName.toLowerCase()) {
        return false;
      }
      return m.name.toLowerCase() === trimmedName.toLowerCase();
    });

    if (exists) {
      const message = `${trimmedName} already exists`;
      setError(message);
      toast.error(message);
      return;
    }

    const trimmedEmail = email.trim();
    if (trimmedEmail && !EMAIL_REGEX.test(trimmedEmail)) {
      const message = "Enter a valid email address";
      setError(message);
      toast.error(message);
      return;
    }

    onAdd(trimmedName, trimmedEmail || undefined, avatar);
    onClose();
  };

  const isAvatarUnchanged =
    JSON.stringify(avatar ?? null) === JSON.stringify(initialAvatar ?? null);

  const stopOwnTouchPropagation = (e: React.TouchEvent<HTMLDivElement>) => {
    // Only stop touches whose DOM target is inside AddMemberModal; portaled dialogs
    // (such as AvatarCropModal) mount on document.body and rely on document touch listeners.
    if (e.target instanceof Node && e.currentTarget.contains(e.target)) {
      e.stopPropagation();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      onTouchStart={stopOwnTouchPropagation}
      onTouchMove={stopOwnTouchPropagation}
      onTouchEnd={stopOwnTouchPropagation}
      onTouchCancel={stopOwnTouchPropagation}
    >
      <div
        ref={overlayRef}
        className="absolute inset-0 bg-black/50 touch-none"
        style={initialOverlayStyle}
        onClick={() => {
          if (isOpen) onClose();
        }}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        className="surface-glass relative flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-border/70 shadow-2xl safe-bottom sm:rounded-2xl"
        style={initialPanelStyle}
      >
        {/* Drag handle pill (visible on mobile) */}
        <div
          className="flex justify-center pt-3 pb-1 shrink-0 cursor-grab active:cursor-grabbing touch-none sm:hidden"
          {...swipe.dragHandlers}
        >
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>

        <div
          className="flex shrink-0 items-center justify-between border-b border-border px-5 pt-4 pb-3"
          {...swipe.dragHandlers}
        >
          <h2 className="text-lg font-semibold">
            {mode === "edit" ? "Edit Member" : "Add Member"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="app-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {error && (
              <div className="px-3 py-2 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm">
                {error}
              </div>
            )}

            <AvatarPicker
              name={name || initialName || "Member"}
              value={avatar}
              onChange={setAvatar}
            />

            <div>
              <label className="text-sm text-muted-foreground mb-1.5 block">
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Enter name"
                className="w-full px-3 py-2.5 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            <div>
              <label className="text-sm text-muted-foreground mb-1.5 block">
                Email (optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                placeholder="name@example.com"
                className="w-full px-3 py-2.5 bg-input border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>

          <div className="shrink-0 border-t border-border px-5 py-3">
            <button
              type="submit"
              disabled={
                !name.trim() ||
                (mode === "edit" &&
                  name === initialName &&
                  email === initialEmail &&
                  isAvatarUnchanged)
              }
              className="w-full py-2.5 bg-primary text-primary-foreground rounded-lg font-medium disabled:opacity-40 active:opacity-80 transition-opacity"
            >
              {mode === "edit" ? "Save Changes" : "Add Member"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
