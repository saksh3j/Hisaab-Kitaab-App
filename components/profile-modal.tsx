"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { AvatarData } from "@/lib/avatar";
import { AvatarPicker } from "@/components/avatar-picker";
import { useBackHandler } from "@/hooks/use-back-handler";
import { useModalTransition } from "@/hooks/use-modal-transition";
import { useSwipeToClose } from "@/hooks/use-swipe-to-close";

interface ProfileModalProps {
  isOpen: boolean;
  initialName: string;
  initialAvatar?: AvatarData;
  onClose: () => void;
  onSave: (name: string, avatar?: AvatarData) => void;
}

export function ProfileModal({
  isOpen,
  initialName,
  initialAvatar,
  onClose,
  onSave,
}: ProfileModalProps) {
  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState<AvatarData | undefined>(initialAvatar);
  const [error, setError] = useState("");

  useBackHandler(isOpen, onClose);
  const transition = useModalTransition(isOpen, 220);
  const swipe = useSwipeToClose({ isOpen, onClose, resetDelay: 0 });

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
      setAvatar(initialAvatar);
      setError("");
    }
  }, [isOpen, initialName, initialAvatar]);

  if (!transition.isMounted) return null;

  const isAvatarUnchanged =
    JSON.stringify(avatar ?? null) === JSON.stringify(initialAvatar ?? null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      const msg = "Name cannot be empty.";
      setError(msg);
      toast.error(msg);
      return;
    }

    onSave(trimmed, avatar);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-black/50 transition-opacity"
        style={{
          opacity: transition.isVisible ? swipe.overlayOpacity : 0,
          transition: swipe.isDragging ? "none" : "opacity 160ms ease",
        }}
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
        className="relative flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-popover shadow-2xl safe-bottom sm:rounded-2xl"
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
          className="flex shrink-0 items-center justify-between border-b border-border px-5 pt-4 pb-3"
          {...swipe.dragHandlers}
        >
          <h2 id="edit-profile-title" className="text-lg font-semibold">
            Edit Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile editor"
            className="rounded-lg p-1.5 hover:bg-muted"
          >
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="app-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {error && (
              <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
                {error}
              </div>
            )}

            <AvatarPicker
              name={name || initialName || "User"}
              value={avatar}
              onChange={setAvatar}
            />

            <div>
              <label
                htmlFor="profile-name-input"
                className="mb-1.5 block text-sm text-muted-foreground"
              >
                Your Name
              </label>
              <input
                id="profile-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
                placeholder="Enter your name"
                className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>
          </div>

          <div className="shrink-0 border-t border-border px-5 py-3">
            <button
              type="submit"
              disabled={!name.trim() || (name === initialName && isAvatarUnchanged)}
              className="w-full rounded-lg bg-primary py-2.5 font-medium text-primary-foreground transition-opacity disabled:opacity-40 active:opacity-80"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
