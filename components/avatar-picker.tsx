"use client";

import { useRef, useState } from "react";
import { Check, ImagePlus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import {
  AVATAR_BG_COLORS,
  AVATAR_PRESETS,
  AvatarData,
  getDefaultAvatarForName,
  getPresetAvatarDataUri,
  processUploadedAvatarFile,
} from "@/lib/avatar";
import { Avatar } from "@/components/avatar";

interface AvatarPickerProps {
  name: string;
  value?: AvatarData;
  onChange: (next: AvatarData) => void;
}

export function AvatarPicker({ name, value, onChange }: AvatarPickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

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

  const handlePhotoSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setIsProcessing(true);
    try {
      const dataUrl = await processUploadedAvatarFile(file);
      onChange({ kind: "upload", dataUrl });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to process image.";
      setError(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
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
          className="border-2 border-border shadow-sm"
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
            disabled={isProcessing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted active:scale-95 disabled:opacity-50"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>{isProcessing ? "Processing..." : "Upload Photo"}</span>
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
                  ? "scale-110 border-foreground ring-2 ring-foreground/20"
                  : "border-black/15 dark:border-white/15"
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
          const src = getPresetAvatarDataUri(presetId, activeBgColor);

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
                  : "border-border/60 hover:scale-105"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={presetId}
                className="h-full w-full object-cover"
                draggable={false}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
