"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Cropper, { type Area, type MediaSize } from "react-easy-crop";
import { Check, Loader2, X, ZoomIn, ZoomOut } from "lucide-react";
import { useBackHandler } from "@/hooks/use-back-handler";
import { type AvatarCropArea, logAvatarDiagnostics } from "@/lib/avatar";

interface AvatarCropModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  isApplying?: boolean;
  onCancel: () => void;
  onConfirm: (croppedAreaPixels: AvatarCropArea) => void;
}

interface AvatarCropModalContentProps {
  imageSrc: string;
  isApplying: boolean;
  onCancel: () => void;
  onConfirm: (croppedAreaPixels: AvatarCropArea) => void;
}

function AvatarCropModalContent({
  imageSrc,
  isApplying,
  onCancel,
  onConfirm,
}: AvatarCropModalContentProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [mediaStatus, setMediaStatus] = useState<"loading" | "loaded" | "error">(
    "loading",
  );

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      setIsVisible(true);
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCropComplete = useCallback(
    (_croppedArea: Area, nextCroppedAreaPixels: Area) => {
      setCroppedAreaPixels(nextCroppedAreaPixels);
    },
    [],
  );

  const handleMediaLoaded = useCallback((mediaSize: MediaSize) => {
    setMediaStatus("loaded");
    logAvatarDiagnostics("cropper:media-loaded", {
      width: mediaSize.width,
      height: mediaSize.height,
      naturalWidth: mediaSize.naturalWidth,
      naturalHeight: mediaSize.naturalHeight,
    });
  }, []);

  const handleMediaError = useCallback(() => {
    setMediaStatus("error");
    logAvatarDiagnostics("cropper:media-error", {
      stage: "cropper-render",
      error: "Cropper img element failed to display normalized image.",
    });
  }, []);

  const handleTouchRequest = useCallback(
    () => mediaStatus === "loaded" && !isApplying,
    [isApplying, mediaStatus],
  );

  const handleApply = () => {
    if (mediaStatus !== "loaded" || !croppedAreaPixels || isApplying) return;
    onConfirm(croppedAreaPixels);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-crop-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/75 transition-opacity duration-150"
        style={{ opacity: isVisible ? 1 : 0 }}
        onClick={() => {
          if (!isApplying) onCancel();
        }}
      />

      {/* Modal Card — solid popover surface without backdrop-filter or scale() so low-end mobile GPUs render Cropper cleanly */}
      <div
        className="relative z-10 flex w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-border/80 bg-popover text-popover-foreground shadow-2xl safe-bottom transition-opacity duration-150 sm:rounded-2xl"
        style={{ opacity: isVisible ? 1 : 0 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-5 py-3.5">
          <div>
            <h3
              id="avatar-crop-title"
              className="text-sm font-semibold text-foreground"
            >
              Adjust Photo
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Drag to reposition and zoom to fit
            </p>
          </div>
          <button
            type="button"
            disabled={isApplying}
            onClick={onCancel}
            aria-label="Cancel crop"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Stable Touch-Isolated Crop Area */}
        <div className="px-4 pt-4">
          <div
            className="relative h-[280px] w-full touch-none select-none overflow-hidden rounded-2xl border border-border/70 bg-[#0E111D] sm:h-[310px]"
            style={{ touchAction: "none" }}
          >
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="round"
              showGrid={false}
              minZoom={1}
              maxZoom={3}
              objectFit="cover"
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={handleCropComplete}
              onMediaLoaded={handleMediaLoaded}
              onTouchRequest={handleTouchRequest}
              classes={{
                containerClassName: "touch-none select-none",
                cropAreaClassName: "touch-none select-none",
                mediaClassName: "touch-none select-none",
              }}
              style={{
                containerStyle: { touchAction: "none" },
                cropAreaStyle: { touchAction: "none" },
                mediaStyle: {
                  touchAction: "none",
                  userSelect: "none",
                  WebkitUserSelect: "none",
                  WebkitTouchCallout: "none",
                },
              }}
              mediaProps={{
                alt: "Selected profile photo",
                draggable: false,
                onError: handleMediaError,
              }}
            />

            {mediaStatus === "loading" && (
              <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#0E111D]/90 text-white">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="text-xs text-white/75">Loading photo...</span>
              </div>
            )}

            {mediaStatus === "error" && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#0E111D] px-6 text-center text-white">
                <X className="h-6 w-6 text-rose-300" />
                <p className="text-sm font-medium">Photo could not be displayed</p>
                <p className="text-xs text-white/70">
                  Close this window and choose another JPEG, PNG, or WebP photo.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Zoom Slider */}
        <div className="px-5 pt-4 pb-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={isApplying || zoom <= 1}
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(2))))}
              aria-label="Zoom out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-muted/50 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>

            <input
              type="range"
              aria-label="Zoom level"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              disabled={isApplying}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-muted accent-primary"
            />

            <button
              type="button"
              disabled={isApplying || zoom >= 3}
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.2).toFixed(2))))}
              aria-label="Zoom in"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-muted/50 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5 px-5 pt-2 pb-5">
          <button
            type="button"
            disabled={isApplying}
            onClick={onCancel}
            className="flex-1 rounded-xl border border-border bg-muted/50 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted active:scale-[0.99] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={mediaStatus !== "loaded" || !croppedAreaPixels || isApplying}
            onClick={handleApply}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-95 active:scale-[0.99] disabled:opacity-50"
          >
            {isApplying ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Applying...</span>
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                <span>Apply Crop</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function AvatarCropModal({
  isOpen,
  imageSrc,
  isApplying = false,
  onCancel,
  onConfirm,
}: AvatarCropModalProps) {
  useBackHandler(isOpen, () => {
    if (!isApplying) onCancel();
  });

  if (!isOpen || !imageSrc || typeof document === "undefined") {
    return null;
  }

  return (
    <AvatarCropModalContent
      key={imageSrc}
      imageSrc={imageSrc}
      isApplying={isApplying}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
