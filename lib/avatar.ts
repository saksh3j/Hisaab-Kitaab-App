import { createAvatar } from "@dicebear/core";
import * as avataaars from "@dicebear/avataaars";

export type AvatarData =
  | {
      kind: "preset";
      presetId: string;
      bgColor: string;
    }
  | {
      kind: "upload";
      dataUrl: string;
    };

export const AVATAR_BG_COLORS = [
  { id: "emerald", hex: "#d1fae5", label: "Mint" },
  { id: "sky", hex: "#dbeafe", label: "Sky" },
  { id: "violet", hex: "#ede9fe", label: "Lavender" },
  { id: "amber", hex: "#fef3c7", label: "Warm Amber" },
  { id: "rose", hex: "#ffe4e6", label: "Rose" },
  { id: "slate", hex: "#e2e8f0", label: "Slate" },
] as const;

export const AVATAR_PRESETS = [
  "Aarav",
  "Ananya",
  "Vivaan",
  "Diya",
  "Kabir",
  "Meera",
  "Rohan",
  "Sanya",
  "Arjun",
  "Nisha",
  "Dev",
  "Kavya",
  "Ishaan",
  "Tara",
  "Aditya",
  "Pooja",
  "Karan",
  "Riya",
  "Siddharth",
  "Neha",
  "Rahul",
  "Priya",
  "Vikram",
  "Zoya",
] as const;

const svgUriCache = new Map<string, string>();

export function getPresetAvatarDataUri(
  presetId: string,
  bgColor: string,
): string {
  const key = `${presetId}:${bgColor}`;
  const cached = svgUriCache.get(key);
  if (cached) return cached;

  const cleanBg = bgColor.replace("#", "");
  const avatar = createAvatar(avataaars, {
    seed: presetId,
    backgroundColor: [cleanBg],
    radius: 50,
  });

  const dataUri = avatar.toDataUri();
  svgUriCache.set(key, dataUri);
  return dataUri;
}

export function getDefaultAvatarForName(
  name: string,
): Extract<AvatarData, { kind: "preset" }> {
  const normalized = name.trim().toLowerCase() || "hk";
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }

  const presetId = AVATAR_PRESETS[hash % AVATAR_PRESETS.length];
  const bgColor = AVATAR_BG_COLORS[hash % AVATAR_BG_COLORS.length].hex;
  return { kind: "preset", presetId, bgColor };
}

export function resolveAvatarSrc(name: string, avatar?: AvatarData): string {
  if (avatar?.kind === "upload" && avatar.dataUrl.startsWith("data:image/")) {
    return avatar.dataUrl;
  }

  const preset =
    avatar?.kind === "preset" ? avatar : getDefaultAvatarForName(name);
  return getPresetAvatarDataUri(preset.presetId, preset.bgColor);
}

const ALLOWED_AVATAR_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const TARGET_AVATAR_SIZE = 256;
const MAX_DATA_URL_LENGTH = 180_000;

export async function processUploadedAvatarFile(file: File): Promise<string> {
  if (!ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
    throw new Error("Please select a JPEG, PNG, or WebP image.");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image is too large. Choose a photo under 10 MB.");
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not load selected image."));
      image.src = objectUrl;
    });

    const sourceWidth = img.naturalWidth || img.width;
    const sourceHeight = img.naturalHeight || img.height;
    if (!sourceWidth || !sourceHeight) {
      throw new Error("Selected image has invalid dimensions.");
    }

    const cropSize = Math.min(sourceWidth, sourceHeight);
    const offsetX = Math.floor((sourceWidth - cropSize) / 2);
    const offsetY = Math.floor((sourceHeight - cropSize) / 2);

    const canvas = document.createElement("canvas");
    canvas.width = TARGET_AVATAR_SIZE;
    canvas.height = TARGET_AVATAR_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas image processing is unavailable.");
    }

    ctx.drawImage(
      img,
      offsetX,
      offsetY,
      cropSize,
      cropSize,
      0,
      0,
      TARGET_AVATAR_SIZE,
      TARGET_AVATAR_SIZE,
    );

    const webpDataUrl = canvas.toDataURL("image/webp", 0.82);
    if (webpDataUrl.startsWith("data:image/webp")) {
      if (webpDataUrl.length <= MAX_DATA_URL_LENGTH) {
        return webpDataUrl;
      }
      return canvas.toDataURL("image/webp", 0.65);
    }

    const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.82);
    if (jpegDataUrl.length <= MAX_DATA_URL_LENGTH) {
      return jpegDataUrl;
    }
    return canvas.toDataURL("image/jpeg", 0.65);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
