"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  AVATAR_BG_COLORS,
  AVATAR_PRESETS,
  type AvatarCropArea,
  AvatarData,
  type AvatarPickerType,
  createCroppedAvatarDataUrl,
  getAvatarPickerCapabilities,
  getDefaultAvatarForName,
  logAvatarDiagnostics,
  normalizeAvatarFile,
  pickAvatarFileWithFileSystemAccess,
  revokeAvatarObjectUrl,
} from "@/lib/avatar";
import { Avatar } from "@/components/avatar";
import { AvatarCropModal } from "@/components/avatar-crop-modal";

interface AvatarPickerProps {
  name: string;
  value?: AvatarData;
  onChange: (next: AvatarData) => void;
}

export function AvatarPicker({ name, value, onChange }: AvatarPickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingCropUrlRef = useRef<string | null>(null);
  const uploadAttemptRef = useRef(0);
  const isPickingFileRef = useRef(false);
  const isMountedRef = useRef(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingPhoto, setIsLoadingPhoto] = useState(false);
  const [error, setError] = useState("");
  const [pendingCropUrl, setPendingCropUrl] = useState<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      uploadAttemptRef.current += 1;
      const currentUrl = pendingCropUrlRef.current;
      pendingCropUrlRef.current = null;
      revokeAvatarObjectUrl(currentUrl);
    };
  }, []);

  const fallbackPreset = getDefaultAvatarForName(name || "User");
  const activeBgColor =
    value?.kind === "preset"
      ? value.bgColor
      : fallbackPreset.kind === "preset"
        ? fallbackPreset.bgColor
        : AVATAR_BG_COLORS[0].hex;
  const activePresetId =
    value?.kind === "preset"
      ? value.presetId
      : fallbackPreset.kind === "preset"
        ? fallbackPreset.presetId
        : AVATAR_PRESETS[0];

  const revokeUrlAfterUnmount = (url: string | null) => {
    if (!url || !url.startsWith("blob:")) return;
    window.setTimeout(() => revokeAvatarObjectUrl(url), 0);
  };

  const closeCropModal = () => {
    const currentUrl = pendingCropUrlRef.current;
    pendingCropUrlRef.current = null;
    setPendingCropUrl(null);
    revokeUrlAfterUnmount(currentUrl);
  };

  const processSelectedFile = async (
    file: File,
    pickerType: AvatarPickerType,
    attempt: number,
  ) => {
    let nextUrl: string | null = null;
    setError("");
    setIsLoadingPhoto(true);

    try {
      const normalized = await normalizeAvatarFile(file, {
        attemptId: attempt,
        pickerType,
        isCancelled: () => !isMountedRef.current || attempt !== uploadAttemptRef.current,
      });
      nextUrl = normalized.objectUrl;

      if (!isMountedRef.current || attempt !== uploadAttemptRef.current) {
        logAvatarDiagnostics("picker:stale-upload-discarded", {
          attemptId: attempt,
          pickerType,
        });
        return;
      }

      const previousUrl = pendingCropUrlRef.current;
      pendingCropUrlRef.current = nextUrl;
      setPendingCropUrl(nextUrl);
      nextUrl = null;
      revokeUrlAfterUnmount(previousUrl);
    } catch (err) {
      if (!isMountedRef.current || attempt !== uploadAttemptRef.current) {
        logAvatarDiagnostics("picker:stale-error-ignored", {
          attemptId: attempt,
          pickerType,
        });
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Could not load selected image. Try another JPEG, PNG, or WebP photo.";
      setError(message);
      toast.error(message);
    } finally {
      revokeAvatarObjectUrl(nextUrl);
      if (isMountedRef.current && attempt === uploadAttemptRef.current) {
        setIsLoadingPhoto(false);
      }
    }
  };

  const handlePhotoSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file || isLoadingPhoto || isProcessing) {
      input.value = "";
      return;
    }

    const attempt = ++uploadAttemptRef.current;
    try {
      await processSelectedFile(file, "html-input", attempt);
    } finally {
      input.value = "";
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleUploadButtonClick = () => {
    if (isProcessing || isLoadingPhoto || isPickingFileRef.current) return;

    const capabilities = getAvatarPickerCapabilities();
    logAvatarDiagnostics("picker:select-start", {
      pickerType: capabilities.pickerType,
      isSecureContext: capabilities.isSecureContext,
      hasShowOpenFilePicker: capabilities.hasShowOpenFilePicker,
    });

    if (
      capabilities.pickerType !== "file-system-access" ||
      !capabilities.showOpenFilePicker
    ) {
      fileInputRef.current?.click();
      return;
    }

    const attempt = ++uploadAttemptRef.current;
    isPickingFileRef.current = true;
    setError("");

    // Invoke showOpenFilePicker synchronously inside the click handler to keep transient user activation.
    void pickAvatarFileWithFileSystemAccess(capabilities.showOpenFilePicker, attempt)
      .then(async (pickResult) => {
        if (!isMountedRef.current || attempt !== uploadAttemptRef.current) return;
        if (pickResult.status === "cancelled") return;
        await processSelectedFile(pickResult.file, "file-system-access", attempt);
      })
      .catch((err) => {
        if (!isMountedRef.current || attempt !== uploadAttemptRef.current) return;
        const message =
          err instanceof Error
            ? err.message
            : "Could not access selected image. Try another JPEG, PNG, or WebP photo.";
        setError(message);
        toast.error(message);
      })
      .finally(() => {
        isPickingFileRef.current = false;
      });
  };

  const handleApplyCrop = async (croppedAreaPixels: AvatarCropArea) => {
    if (!pendingCropUrl || isProcessing) return;

    setError("");
    setIsProcessing(true);
    try {
      const dataUrl = await createCroppedAvatarDataUrl(
        pendingCropUrl,
        croppedAreaPixels,
      );
      if (!isMountedRef.current) return;
      onChange({ kind: "upload", dataUrl });
      closeCropModal();
    } catch (err) {
      if (!isMountedRef.current) return;
      const message =
        err instanceof Error ? err.message : "Failed to process image.";
      setError(message);
      toast.error(message);
    } finally {
      if (isMountedRef.current) {
        setIsProcessing(false);
      }
    }
  };

  return (
    <div className="space-y-3">
      {/* Large Preview + Upload Trigger */}
      <div className="flex flex-col items-center gap-2.5">
        <Avatar
          name={name || "User"}
          avatar={value ?? fallbackPreset}
          size="xl"
          className="border-2 border-foreground/20 ring-1 ring-foreground/10 shadow-sm"
        />

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoSelect}
            className="hidden"
          />
          <button
            type="button"
            disabled={isProcessing || isLoadingPhoto}
            onClick={handleUploadButtonClick}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted active:scale-95 disabled:opacity-50"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>
              {isProcessing
                ? "Processing..."
                : isLoadingPhoto
                  ? "Loading photo..."
                  : "Upload Photo"}
            </span>
          </button>

          {value?.kind === "upload" && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  kind: "preset",
                  presetId: activePresetId,
                  bgColor: activeBgColor,
                })
              }
              className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Use Avatar</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </div>
      )}

      {/* Background Color Selector */}
      <div className="flex items-center justify-center gap-2">
        {AVATAR_BG_COLORS.map((color) => {
          const isSelected =
            value?.kind !== "upload" && activeBgColor === color.hex;
          return (
            <button
              key={color.id}
              type="button"
              onClick={() =>
                onChange({
                  kind: "preset",
                  presetId: activePresetId,
                  bgColor: color.hex,
                })
              }
              aria-label={`Select ${color.label} background`}
              title={color.label}
              className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform active:scale-95 ${
                isSelected
                  ? "scale-110 border-primary ring-2 ring-primary/35"
                  : "border-foreground/25 dark:border-white/20"
              }`}
              style={{ backgroundColor: color.hex }}
            >
              {isSelected && <Check className="h-3.5 w-3.5 text-slate-900" />}
            </button>
          );
        })}
      </div>

      {/* Predefined Avatar Grid */}
      <div className="app-scrollbar app-scrollbar-compact grid max-h-40 grid-cols-6 gap-2 overflow-y-auto rounded-xl border border-border/80 bg-muted/20 p-2">
        {AVATAR_PRESETS.map((presetId) => {
          const isSelected =
            value?.kind !== "upload" && activePresetId === presetId;

          return (
            <button
              key={presetId}
              type="button"
              onClick={() =>
                onChange({
                  kind: "preset",
                  presetId,
                  bgColor: activeBgColor,
                })
              }
              aria-label={`Select ${presetId} avatar`}
              className={`aspect-square overflow-hidden rounded-full border transition-transform active:scale-95 ${
                isSelected
                  ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-popover"
                  : "border-foreground/15 hover:scale-105 dark:border-white/15"
              }`}
            >
              <Avatar
                name={presetId}
                avatar={{
                  kind: "preset",
                  presetId,
                  bgColor: activeBgColor,
                }}
                size="full"
                className="border-0"
              />
            </button>
          );
        })}
      </div>

      <AvatarCropModal
        isOpen={pendingCropUrl !== null}
        imageSrc={pendingCropUrl}
        isApplying={isProcessing}
        onCancel={closeCropModal}
        onConfirm={handleApplyCrop}
      />
    </div>
  );
}
