import { AvatarFullConfig, genConfig } from "react-nice-avatar";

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

// 25 visually distinct presets (23 young/adult + 1 older man + 1 older woman).
const CURATED_AVATAR_CONFIGS = {
  Aarav: {
    sex: "man",
    faceColor: "#F9C9B6",
    earSize: "small",
    eyeStyle: "smile",
    noseStyle: "short",
    mouthStyle: "laugh",
    shirtStyle: "hoody",
    glassesStyle: "none",
    hairColor: "#1F2937",
    hairStyle: "thick",
    hatStyle: "none",
    hatColor: "#1F2937",
    eyeBrowStyle: "up",
    shirtColor: "#2563EB",
  },
  Ananya: {
    sex: "woman",
    faceColor: "#F9C9B6",
    earSize: "small",
    eyeStyle: "oval",
    noseStyle: "short",
    mouthStyle: "smile",
    shirtStyle: "polo",
    glassesStyle: "round",
    hairColor: "#3B2314",
    hairStyle: "womanLong",
    hatStyle: "none",
    hatColor: "#3B2314",
    eyeBrowStyle: "upWoman",
    shirtColor: "#EC4899",
  },
  Vivaan: {
    sex: "man",
    faceColor: "#D99B78",
    earSize: "big",
    eyeStyle: "circle",
    noseStyle: "round",
    mouthStyle: "peace",
    shirtStyle: "short",
    glassesStyle: "square",
    hairColor: "#111827",
    hairStyle: "mohawk",
    hatStyle: "none",
    hatColor: "#111827",
    eyeBrowStyle: "up",
    shirtColor: "#10B981",
  },
  Diya: {
    sex: "woman",
    faceColor: "#AC6651",
    earSize: "small",
    eyeStyle: "smile",
    noseStyle: "round",
    mouthStyle: "laugh",
    shirtStyle: "hoody",
    glassesStyle: "none",
    hairColor: "#18181B",
    hairStyle: "womanShort",
    hatStyle: "none",
    hatColor: "#18181B",
    eyeBrowStyle: "upWoman",
    shirtColor: "#F59E0B",
  },
  Kabir: {
    sex: "man",
    faceColor: "#F9C9B6",
    earSize: "small",
    eyeStyle: "oval",
    noseStyle: "long",
    mouthStyle: "smile",
    shirtStyle: "polo",
    glassesStyle: "none",
    hairColor: "#5C3A21",
    hairStyle: "normal",
    hatStyle: "beanie",
    hatColor: "#DC2626",
    eyeBrowStyle: "up",
    shirtColor: "#1E293B",
  },
  Meera: {
    sex: "woman",
    faceColor: "#F3D2C1",
    earSize: "small",
    eyeStyle: "circle",
    noseStyle: "short",
    mouthStyle: "peace",
    shirtStyle: "short",
    glassesStyle: "square",
    hairColor: "#7C2D12",
    hairStyle: "womanLong",
    hatStyle: "none",
    hatColor: "#7C2D12",
    eyeBrowStyle: "upWoman",
    shirtColor: "#7C3AED",
  },
  Rohan: {
    sex: "man",
    faceColor: "#C68663",
    earSize: "small",
    eyeStyle: "smile",
    noseStyle: "short",
    mouthStyle: "smile",
    shirtStyle: "short",
    glassesStyle: "round",
    hairColor: "#171717",
    hairStyle: "thick",
    hatStyle: "none",
    hatColor: "#171717",
    eyeBrowStyle: "up",
    shirtColor: "#0EA5E9",
  },
  Sanya: {
    sex: "woman",
    faceColor: "#D99B78",
    earSize: "big",
    eyeStyle: "oval",
    noseStyle: "long",
    mouthStyle: "laugh",
    shirtStyle: "polo",
    glassesStyle: "none",
    hairColor: "#27272A",
    hairStyle: "womanShort",
    hatStyle: "beanie",
    hatColor: "#0D9488",
    eyeBrowStyle: "upWoman",
    shirtColor: "#F43F5E",
  },
  Arjun: {
    sex: "man",
    faceColor: "#AC6651",
    earSize: "small",
    eyeStyle: "circle",
    noseStyle: "short",
    mouthStyle: "laugh",
    shirtStyle: "hoody",
    glassesStyle: "none",
    hairColor: "#0F172A",
    hairStyle: "normal",
    hatStyle: "turban",
    hatColor: "#F97316",
    eyeBrowStyle: "up",
    shirtColor: "#0F766E",
  },
  Nisha: {
    sex: "woman",
    faceColor: "#F9C9B6",
    earSize: "small",
    eyeStyle: "smile",
    noseStyle: "short",
    mouthStyle: "smile",
    shirtStyle: "hoody",
    glassesStyle: "square",
    hairColor: "#451A03",
    hairStyle: "womanLong",
    hatStyle: "none",
    hatColor: "#451A03",
    eyeBrowStyle: "upWoman",
    shirtColor: "#059669",
  },
  Dev: {
    sex: "man",
    faceColor: "#FFE2D4",
    earSize: "big",
    eyeStyle: "oval",
    noseStyle: "round",
    mouthStyle: "peace",
    shirtStyle: "polo",
    glassesStyle: "round",
    hairColor: "#92400E",
    hairStyle: "thick",
    hatStyle: "none",
    hatColor: "#92400E",
    eyeBrowStyle: "up",
    shirtColor: "#6366F1",
  },
  Kavya: {
    sex: "woman",
    faceColor: "#C68663",
    earSize: "small",
    eyeStyle: "circle",
    noseStyle: "short",
    mouthStyle: "laugh",
    shirtStyle: "short",
    glassesStyle: "none",
    hairColor: "#111827",
    hairStyle: "womanLong",
    hatStyle: "beanie",
    hatColor: "#E11D48",
    eyeBrowStyle: "upWoman",
    shirtColor: "#14B8A6",
  },
  Ishaan: {
    sex: "man",
    faceColor: "#F3D2C1",
    earSize: "small",
    eyeStyle: "circle",
    noseStyle: "long",
    mouthStyle: "laugh",
    shirtStyle: "short",
    glassesStyle: "none",
    hairColor: "#1E1B4B",
    hairStyle: "mohawk",
    hatStyle: "none",
    hatColor: "#1E1B4B",
    eyeBrowStyle: "up",
    shirtColor: "#EF4444",
  },
  Tara: {
    sex: "woman",
    faceColor: "#AC6651",
    earSize: "small",
    eyeStyle: "oval",
    noseStyle: "round",
    mouthStyle: "peace",
    shirtStyle: "polo",
    glassesStyle: "round",
    hairColor: "#1C1917",
    hairStyle: "womanShort",
    hatStyle: "none",
    hatColor: "#1C1917",
    eyeBrowStyle: "upWoman",
    shirtColor: "#8B5CF6",
  },
  Aditya: {
    sex: "man",
    faceColor: "#D99B78",
    earSize: "small",
    eyeStyle: "smile",
    noseStyle: "round",
    mouthStyle: "peace",
    shirtStyle: "hoody",
    glassesStyle: "square",
    hairColor: "#292524",
    hairStyle: "normal",
    hatStyle: "none",
    hatColor: "#292524",
    eyeBrowStyle: "up",
    shirtColor: "#F97316",
  },
  Pooja: {
    sex: "woman",
    faceColor: "#FFE2D4",
    earSize: "big",
    eyeStyle: "smile",
    noseStyle: "short",
    mouthStyle: "laugh",
    shirtStyle: "short",
    glassesStyle: "none",
    hairColor: "#78350F",
    hairStyle: "womanLong",
    hatStyle: "none",
    hatColor: "#78350F",
    eyeBrowStyle: "upWoman",
    shirtColor: "#0284C7",
  },
  Karan: {
    sex: "man",
    faceColor: "#8D553E",
    earSize: "small",
    eyeStyle: "oval",
    noseStyle: "short",
    mouthStyle: "laugh",
    shirtStyle: "polo",
    glassesStyle: "none",
    hairColor: "#171717",
    hairStyle: "thick",
    hatStyle: "beanie",
    hatColor: "#4F46E5",
    eyeBrowStyle: "up",
    shirtColor: "#F59E0B",
  },
  Riya: {
    sex: "woman",
    faceColor: "#F9C9B6",
    earSize: "small",
    eyeStyle: "circle",
    noseStyle: "long",
    mouthStyle: "smile",
    shirtStyle: "hoody",
    glassesStyle: "none",
    hairColor: "#0F172A",
    hairStyle: "womanShort",
    hatStyle: "none",
    hatColor: "#0F172A",
    eyeBrowStyle: "upWoman",
    shirtColor: "#10B981",
  },
  Siddharth: {
    sex: "man",
    faceColor: "#F9C9B6",
    earSize: "big",
    eyeStyle: "oval",
    noseStyle: "short",
    mouthStyle: "smile",
    shirtStyle: "short",
    glassesStyle: "square",
    hairColor: "#4A2C2A",
    hairStyle: "thick",
    hatStyle: "none",
    hatColor: "#4A2C2A",
    eyeBrowStyle: "up",
    shirtColor: "#9333EA",
  },
  Neha: {
    sex: "woman",
    faceColor: "#8D553E",
    earSize: "small",
    eyeStyle: "smile",
    noseStyle: "round",
    mouthStyle: "smile",
    shirtStyle: "polo",
    glassesStyle: "square",
    hairColor: "#18181B",
    hairStyle: "womanLong",
    hatStyle: "none",
    hatColor: "#18181B",
    eyeBrowStyle: "upWoman",
    shirtColor: "#EAB308",
  },
  Rahul: {
    sex: "man",
    faceColor: "#C68663",
    earSize: "small",
    eyeStyle: "circle",
    noseStyle: "long",
    mouthStyle: "peace",
    shirtStyle: "hoody",
    glassesStyle: "round",
    hairColor: "#1E293B",
    hairStyle: "normal",
    hatStyle: "beanie",
    hatColor: "#059669",
    eyeBrowStyle: "up",
    shirtColor: "#334155",
  },
  Priya: {
    sex: "woman",
    faceColor: "#D99B78",
    earSize: "small",
    eyeStyle: "oval",
    noseStyle: "short",
    mouthStyle: "peace",
    shirtStyle: "hoody",
    glassesStyle: "none",
    hairColor: "#581C87",
    hairStyle: "womanShort",
    hatStyle: "none",
    hatColor: "#581C87",
    eyeBrowStyle: "upWoman",
    shirtColor: "#06B6D4",
  },
  Zoya: {
    sex: "woman",
    faceColor: "#F3D2C1",
    earSize: "small",
    eyeStyle: "circle",
    noseStyle: "short",
    mouthStyle: "laugh",
    shirtStyle: "polo",
    glassesStyle: "none",
    hairColor: "#1F2937",
    hairStyle: "womanLong",
    hatStyle: "turban",
    hatColor: "#EC4899",
    eyeBrowStyle: "upWoman",
    shirtColor: "#0F172A",
  },
  // Single older male avatar
  Vikram: {
    sex: "man",
    faceColor: "#F3D2C1",
    earSize: "big",
    eyeStyle: "oval",
    noseStyle: "long",
    mouthStyle: "smile",
    shirtStyle: "polo",
    glassesStyle: "round",
    hairColor: "#CBD5E1",
    hairStyle: "normal",
    hatStyle: "none",
    hatColor: "#CBD5E1",
    eyeBrowStyle: "up",
    shirtColor: "#475569",
  },
  // Single older female avatar
  Savitri: {
    sex: "woman",
    faceColor: "#D99B78",
    earSize: "small",
    eyeStyle: "smile",
    noseStyle: "round",
    mouthStyle: "smile",
    shirtStyle: "short",
    glassesStyle: "round",
    hairColor: "#CBD5E1",
    hairStyle: "womanLong",
    hatStyle: "none",
    hatColor: "#CBD5E1",
    eyeBrowStyle: "upWoman",
    shirtColor: "#0D9488",
  },
} satisfies Record<
  string,
  Omit<Required<AvatarFullConfig>, "bgColor" | "isGradient" | "hairColorRandom">
>;

export const AVATAR_PRESETS = Object.keys(
  CURATED_AVATAR_CONFIGS,
) as Array<keyof typeof CURATED_AVATAR_CONFIGS>;

const configCache = new Map<string, Required<AvatarFullConfig>>();

export function getNiceAvatarConfig(
  presetId: string,
  bgColor: string,
): Required<AvatarFullConfig> {
  const key = `${presetId}:${bgColor}`;
  const cached = configCache.get(key);
  if (cached) return cached;

  const curated =
    CURATED_AVATAR_CONFIGS[presetId as keyof typeof CURATED_AVATAR_CONFIGS];
  const base = curated ?? genConfig(presetId);

  const config: Required<AvatarFullConfig> = {
    hairColorRandom: false,
    ...base,
    bgColor,
    isGradient: false,
  };
  configCache.set(key, config);
  return config;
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
