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

// 39 visually distinct presets:
// 27 young/adult male + 10 young/adult female + 1 older male + 1 older female.
const CURATED_AVATAR_CONFIGS = {
  // ── Young / Adult Male Avatars (27) ───────────────────────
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#1F2937",
    eyeBrowStyle: "up",
    shirtColor: "#2563EB",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#111827",
    eyeBrowStyle: "up",
    shirtColor: "#10B981",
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
    hairColorRandom: false,
    hatStyle: "beanie",
    hatColor: "#DC2626",
    eyeBrowStyle: "up",
    shirtColor: "#1E293B",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#171717",
    eyeBrowStyle: "up",
    shirtColor: "#0EA5E9",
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
    hairColorRandom: false,
    hatStyle: "turban",
    hatColor: "#F97316",
    eyeBrowStyle: "up",
    shirtColor: "#0F766E",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#92400E",
    eyeBrowStyle: "up",
    shirtColor: "#6366F1",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#1E1B4B",
    eyeBrowStyle: "up",
    shirtColor: "#EF4444",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#292524",
    eyeBrowStyle: "up",
    shirtColor: "#F97316",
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
    hairColorRandom: false,
    hatStyle: "beanie",
    hatColor: "#4F46E5",
    eyeBrowStyle: "up",
    shirtColor: "#F59E0B",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#4A2C2A",
    eyeBrowStyle: "up",
    shirtColor: "#9333EA",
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
    hairColorRandom: false,
    hatStyle: "beanie",
    hatColor: "#059669",
    eyeBrowStyle: "up",
    shirtColor: "#334155",
  },
  Kunal: {
    sex: "man",
    faceColor: "#F3D2C1",
    earSize: "small",
    eyeStyle: "oval",
    noseStyle: "short",
    mouthStyle: "laugh",
    shirtStyle: "short",
    glassesStyle: "none",
    hairColor: "#3B2314",
    hairStyle: "normal",
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#3B2314",
    eyeBrowStyle: "up",
    shirtColor: "#0891B2",
  },
  Nikhil: {
    sex: "man",
    faceColor: "#E8B89A",
    earSize: "big",
    eyeStyle: "circle",
    noseStyle: "round",
    mouthStyle: "smile",
    shirtStyle: "polo",
    glassesStyle: "square",
    hairColor: "#1F2937",
    hairStyle: "normal",
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#1F2937",
    eyeBrowStyle: "up",
    shirtColor: "#6958D6",
  },
  Yash: {
    sex: "man",
    faceColor: "#FFE2D4",
    earSize: "small",
    eyeStyle: "smile",
    noseStyle: "long",
    mouthStyle: "peace",
    shirtStyle: "hoody",
    glassesStyle: "none",
    hairColor: "#6D3B1E",
    hairStyle: "thick",
    hairColorRandom: true,
    hatStyle: "none",
    hatColor: "#6D3B1E",
    eyeBrowStyle: "up",
    shirtColor: "#14B8A6",
  },
  Manav: {
    sex: "man",
    faceColor: "#F9C9B6",
    earSize: "big",
    eyeStyle: "circle",
    noseStyle: "short",
    mouthStyle: "laugh",
    shirtStyle: "polo",
    glassesStyle: "round",
    hairColor: "#27272A",
    hairStyle: "mohawk",
    hairColorRandom: true,
    hatStyle: "none",
    hatColor: "#27272A",
    eyeBrowStyle: "up",
    shirtColor: "#E11D48",
  },
  Varun: {
    sex: "man",
    faceColor: "#D99B78",
    earSize: "small",
    eyeStyle: "oval",
    noseStyle: "long",
    mouthStyle: "peace",
    shirtStyle: "short",
    glassesStyle: "round",
    hairColor: "#312E81",
    hairStyle: "normal",
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#312E81",
    eyeBrowStyle: "up",
    shirtColor: "#D97706",
  },
  Pranav: {
    sex: "man",
    faceColor: "#F3D2C1",
    earSize: "small",
    eyeStyle: "smile",
    noseStyle: "round",
    mouthStyle: "laugh",
    shirtStyle: "hoody",
    glassesStyle: "round",
    hairColor: "#451A03",
    hairStyle: "thick",
    hairColorRandom: true,
    hatStyle: "none",
    hatColor: "#451A03",
    eyeBrowStyle: "up",
    shirtColor: "#0284C7",
  },
  Om: {
    sex: "man",
    faceColor: "#C68663",
    earSize: "big",
    eyeStyle: "circle",
    noseStyle: "short",
    mouthStyle: "smile",
    shirtStyle: "short",
    glassesStyle: "none",
    hairColor: "#111827",
    hairStyle: "womanShort",
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#111827",
    eyeBrowStyle: "up",
    shirtColor: "#059669",
  },
  Harsh: {
    sex: "man",
    faceColor: "#FFE2D4",
    earSize: "small",
    eyeStyle: "oval",
    noseStyle: "long",
    mouthStyle: "laugh",
    shirtStyle: "hoody",
    glassesStyle: "square",
    hairColor: "#7C2D12",
    hairStyle: "mohawk",
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#7C2D12",
    eyeBrowStyle: "up",
    shirtColor: "#1E293B",
  },
  Reyansh: {
    sex: "man",
    faceColor: "#F9C9B6",
    earSize: "small",
    eyeStyle: "smile",
    noseStyle: "short",
    mouthStyle: "smile",
    shirtStyle: "polo",
    glassesStyle: "none",
    hairColor: "#B45309",
    hairStyle: "womanShort",
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#B45309",
    eyeBrowStyle: "up",
    shirtColor: "#4338CA",
  },
  Samar: {
    sex: "man",
    faceColor: "#AC6651",
    earSize: "big",
    eyeStyle: "oval",
    noseStyle: "round",
    mouthStyle: "peace",
    shirtStyle: "short",
    glassesStyle: "square",
    hairColor: "#0F172A",
    hairStyle: "normal",
    hairColorRandom: false,
    hatStyle: "beanie",
    hatColor: "#0EA5E9",
    eyeBrowStyle: "up",
    shirtColor: "#F43F5E",
  },
  Tushar: {
    sex: "man",
    faceColor: "#E8B89A",
    earSize: "small",
    eyeStyle: "circle",
    noseStyle: "long",
    mouthStyle: "peace",
    shirtStyle: "polo",
    glassesStyle: "none",
    hairColor: "#292524",
    hairStyle: "thick",
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#292524",
    eyeBrowStyle: "up",
    shirtColor: "#0D9488",
  },
  Lakshya: {
    sex: "man",
    faceColor: "#F3D2C1",
    earSize: "big",
    eyeStyle: "smile",
    noseStyle: "round",
    mouthStyle: "laugh",
    shirtStyle: "short",
    glassesStyle: "none",
    hairColor: "#5C3A21",
    hairStyle: "thick",
    hairColorRandom: true,
    hatStyle: "none",
    hatColor: "#5C3A21",
    eyeBrowStyle: "up",
    shirtColor: "#4D7C0F",
  },
  Zaid: {
    sex: "man",
    faceColor: "#D99B78",
    earSize: "small",
    eyeStyle: "oval",
    noseStyle: "short",
    mouthStyle: "smile",
    shirtStyle: "hoody",
    glassesStyle: "square",
    hairColor: "#171717",
    hairStyle: "womanShort",
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#171717",
    eyeBrowStyle: "up",
    shirtColor: "#6958D6",
  },
  Shaurya: {
    sex: "man",
    faceColor: "#F9C9B6",
    earSize: "small",
    eyeStyle: "smile",
    noseStyle: "long",
    mouthStyle: "peace",
    shirtStyle: "polo",
    glassesStyle: "round",
    hairColor: "#0F172A",
    hairStyle: "normal",
    hairColorRandom: false,
    hatStyle: "turban",
    hatColor: "#2563EB",
    eyeBrowStyle: "up",
    shirtColor: "#F59E0B",
  },
  Vedant: {
    sex: "man",
    faceColor: "#FFE2D4",
    earSize: "big",
    eyeStyle: "circle",
    noseStyle: "round",
    mouthStyle: "laugh",
    shirtStyle: "short",
    glassesStyle: "round",
    hairColor: "#3B2314",
    hairStyle: "womanLong",
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#3B2314",
    eyeBrowStyle: "up",
    shirtColor: "#0F766E",
  },
  Raghav: {
    sex: "man",
    faceColor: "#C68663",
    earSize: "small",
    eyeStyle: "oval",
    noseStyle: "short",
    mouthStyle: "peace",
    shirtStyle: "hoody",
    glassesStyle: "none",
    hairColor: "#1E293B",
    hairStyle: "mohawk",
    hairColorRandom: true,
    hatStyle: "none",
    hatColor: "#1E293B",
    eyeBrowStyle: "up",
    shirtColor: "#DC2626",
  },

  // ── Young / Adult Female Avatars (10) ─────────────────────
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#3B2314",
    eyeBrowStyle: "upWoman",
    shirtColor: "#EC4899",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#18181B",
    eyeBrowStyle: "upWoman",
    shirtColor: "#F59E0B",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#7C2D12",
    eyeBrowStyle: "upWoman",
    shirtColor: "#7C3AED",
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
    hairColorRandom: false,
    hatStyle: "beanie",
    hatColor: "#0D9488",
    eyeBrowStyle: "upWoman",
    shirtColor: "#F43F5E",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#451A03",
    eyeBrowStyle: "upWoman",
    shirtColor: "#059669",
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
    hairColorRandom: false,
    hatStyle: "beanie",
    hatColor: "#E11D48",
    eyeBrowStyle: "upWoman",
    shirtColor: "#14B8A6",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#1C1917",
    eyeBrowStyle: "upWoman",
    shirtColor: "#8B5CF6",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#78350F",
    eyeBrowStyle: "upWoman",
    shirtColor: "#0284C7",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#0F172A",
    eyeBrowStyle: "upWoman",
    shirtColor: "#10B981",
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#18181B",
    eyeBrowStyle: "upWoman",
    shirtColor: "#EAB308",
  },

  // ── Older Male & Older Female (2) ─────────────────────────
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#CBD5E1",
    eyeBrowStyle: "up",
    shirtColor: "#475569",
  },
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
    hairColorRandom: false,
    hatStyle: "none",
    hatColor: "#CBD5E1",
    eyeBrowStyle: "upWoman",
    shirtColor: "#0D9488",
  },
} satisfies Record<
  string,
  Omit<Required<AvatarFullConfig>, "bgColor" | "isGradient">
>;

// Legacy presets kept so any existing saved avatars continue rendering identically.
const LEGACY_AVATAR_CONFIGS: Record<
  string,
  Omit<Required<AvatarFullConfig>, "bgColor" | "isGradient">
> = {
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
    hairColorRandom: false,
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
    hairColorRandom: false,
    hatStyle: "turban",
    hatColor: "#EC4899",
    eyeBrowStyle: "upWoman",
    shirtColor: "#0F172A",
  },
};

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
    CURATED_AVATAR_CONFIGS[presetId as keyof typeof CURATED_AVATAR_CONFIGS] ??
    LEGACY_AVATAR_CONFIGS[presetId];
  const base = curated ?? genConfig(presetId);

  const config: Required<AvatarFullConfig> = {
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
const MAX_NORMALIZED_DIMENSION = 1280;
const NORMALIZE_QUALITY = 0.84;
const ALPHA_SAMPLE_SIZE = 64;
const TARGET_AVATAR_SIZE = 288;
const MAX_DATA_URL_LENGTH = 180_000;

export interface AvatarCropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NormalizedAvatarResult {
  objectUrl: string;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  mimeType: string;
  byteSize: number;
  decodeMethod: "bitmap" | "html-image";
}

export function logAvatarDiagnostics(
  stage: string,
  metadata: Record<string, unknown>,
): void {
  if (process.env.NODE_ENV !== "development") return;
  console.debug(`[avatar:${stage}]`, metadata);
}

function inferMimeFromMagicBytes(bytes: Uint8Array): string {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return "";
}

function inferUnsupportedFormatFromMagicBytes(bytes: Uint8Array): string | null {
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return "image/gif";
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  ) {
    return "application/pdf";
  }
  if (
    bytes.length >= 12 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    return "image/heic";
  }
  return null;
}

function normalizeDeclaredMime(file: File): string {
  const raw = file.type.trim().toLowerCase();
  if (raw === "image/jpg") return "image/jpeg";
  return raw;
}

export function validateAvatarFile(file: File): void {
  const mimeType = normalizeDeclaredMime(file);
  const hasSupportedExtension = /\.(jpe?g|png|webp)$/i.test(file.name);
  const hasSupportedMime = ALLOWED_AVATAR_MIME_TYPES.has(mimeType);

  // Some mobile file providers omit MIME metadata for valid JPEG/PNG/WebP files.
  // Only fall back to the filename extension when MIME type is empty.
  if (!hasSupportedMime && !(mimeType === "" && hasSupportedExtension)) {
    throw new Error("Please select a JPEG, PNG, or WebP image.");
  }

  if (file.size <= 0) {
    throw new Error("Selected image file is empty.");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image is too large. Choose a photo under 10 MB.");
  }
}

export function computeNormalizedDimensions(
  width: number,
  height: number,
  maxDimension = MAX_NORMALIZED_DIMENSION,
): { width: number; height: number } {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error("Selected image has invalid dimensions.");
  }

  const longestSide = Math.max(width, height);
  if (longestSide <= maxDimension) {
    return {
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
    };
  }

  const scale = maxDimension / longestSide;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Decode an image source deterministically by waiting for the load event first,
 * then warming decode() non-fatally so cold mobile browsers never reject before onload.
 */
export async function loadAvatarImage(src: string): Promise<HTMLImageElement> {
  if (typeof window === "undefined") {
    throw new Error("Image processing is only available in the browser.");
  }

  const image = new window.Image();

  // Register listeners before assigning src so fast cached/blob loads never race ahead.
  const loadPromise = new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Image load event failed."));
  });
  loadPromise.catch(() => {});

  image.src = src;

  try {
    if (!image.complete) {
      await loadPromise;
    } else if (!(image.naturalWidth || image.width)) {
      await loadPromise;
    }
  } catch {
    throw new Error(
      "Could not load selected image. Try another JPEG, PNG, or WebP photo.",
    );
  } finally {
    image.onload = null;
    image.onerror = null;
  }

  if (typeof image.decode === "function") {
    try {
      await image.decode();
    } catch {
      // Safari/iOS and cold WebViews may reject decode() even after onload succeeded.
    }
  }

  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) {
    throw new Error(
      "Could not load selected image. The file may be corrupted or unsupported.",
    );
  }

  return image;
}

async function materializeAvatarBlob(
  file: File,
): Promise<{ blob: Blob; detectedMime: string }> {
  const declaredMime = normalizeDeclaredMime(file);

  let buffer: ArrayBuffer;
  try {
    if (typeof file.arrayBuffer === "function") {
      buffer = await file.arrayBuffer();
    } else {
      buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        if (typeof FileReader !== "function") {
          reject(new Error("FileReader is unavailable."));
          return;
        }
        const reader = new FileReader();
        const cleanup = () => {
          reader.onload = null;
          reader.onerror = null;
          reader.onabort = null;
        };
        reader.onload = () => {
          cleanup();
          if (reader.result instanceof ArrayBuffer) {
            resolve(reader.result);
          } else {
            reject(new Error("Could not read image bytes."));
          }
        };
        reader.onerror = () => {
          cleanup();
          reject(new Error("Could not read image bytes."));
        };
        reader.onabort = () => {
          cleanup();
          reject(new Error("Image read was aborted."));
        };
        reader.readAsArrayBuffer(file);
      });
    }
  } catch {
    throw new Error(
      "Could not read the selected image file (stage: file-read). Please select it again.",
    );
  }

  if (!buffer || buffer.byteLength <= 0) {
    throw new Error(
      "Selected image file is empty or unreadable (stage: file-read).",
    );
  }

  const bytes = new Uint8Array(buffer);
  const unsupportedMime = inferUnsupportedFormatFromMagicBytes(bytes);
  if (unsupportedMime) {
    throw new Error(
      "Unsupported file content. Please select a JPEG, PNG, or WebP image (stage: file-read).",
    );
  }

  const magicMime = inferMimeFromMagicBytes(bytes);
  if (declaredMime && magicMime && declaredMime !== magicMime) {
    throw new Error(
      "Selected file contents do not match its declared image type (stage: file-read).",
    );
  }

  if (!declaredMime && !magicMime) {
    throw new Error(
      "Selected file is not a recognized JPEG, PNG, or WebP image (stage: file-read).",
    );
  }

  const effectiveMime = magicMime || declaredMime;
  return {
    blob: new Blob([bytes], { type: effectiveMime }),
    detectedMime: effectiveMime,
  };
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    if (typeof FileReader !== "function") {
      reject(new Error("FileReader is unavailable (stage: file-read)."));
      return;
    }
    const reader = new FileReader();
    const cleanup = () => {
      reader.onload = null;
      reader.onerror = null;
      reader.onabort = null;
    };
    reader.onload = () => {
      cleanup();
      if (typeof reader.result === "string" && reader.result.startsWith("data:")) {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image as data URL (stage: file-read)."));
      }
    };
    reader.onerror = () => {
      cleanup();
      reject(new Error("Could not read image as data URL (stage: file-read)."));
    };
    reader.onabort = () => {
      cleanup();
      reject(new Error("Image reading was aborted (stage: file-read)."));
    };
    reader.readAsDataURL(blob);
  });
}

async function decodeWithImageBitmap(blob: Blob): Promise<ImageBitmap | null> {
  if (typeof createImageBitmap !== "function") {
    return null;
  }

  try {
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
    } catch {
      // Older mobile browsers may support single-argument createImageBitmap only.
      bitmap = await createImageBitmap(blob);
    }

    if (!bitmap || bitmap.width <= 0 || bitmap.height <= 0) {
      bitmap?.close?.();
      return null;
    }

    return bitmap;
  } catch {
    return null;
  }
}

function fileMayHaveTransparency(file: File, detectedMime: string): boolean {
  const mime = detectedMime || normalizeDeclaredMime(file);
  if (mime === "image/png" || mime === "image/webp") return true;
  if (mime === "") return /\.(png|webp)$/i.test(file.name);
  return false;
}

function hasTransparentPixels(source: CanvasImageSource): boolean {
  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = ALPHA_SAMPLE_SIZE;
  sampleCanvas.height = ALPHA_SAMPLE_SIZE;

  try {
    const ctx = sampleCanvas.getContext("2d");
    if (!ctx) return false;
    ctx.clearRect(0, 0, ALPHA_SAMPLE_SIZE, ALPHA_SAMPLE_SIZE);
    ctx.drawImage(source, 0, 0, ALPHA_SAMPLE_SIZE, ALPHA_SAMPLE_SIZE);
    const { data } = ctx.getImageData(0, 0, ALPHA_SAMPLE_SIZE, ALPHA_SAMPLE_SIZE);
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 255) return true;
    }
    return false;
  } catch {
    return false;
  } finally {
    sampleCanvas.width = 0;
    sampleCanvas.height = 0;
  }
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",");
  if (!header || !base64) {
    throw new Error("Could not process selected image (stage: normalize).");
  }
  const mimeMatch = /data:([^;]+);base64/i.exec(header);
  const mimeType = mimeMatch?.[1] ?? "image/jpeg";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob> {
  if (typeof canvas.toBlob === "function") {
    const blob = await new Promise<Blob | null>((resolve) => {
      try {
        canvas.toBlob((result) => resolve(result), mimeType, quality);
      } catch {
        resolve(null);
      }
    });
    if (blob && blob.size > 0) {
      return blob;
    }
  }

  return dataUrlToBlob(canvas.toDataURL(mimeType, quality));
}

export function revokeAvatarObjectUrl(url: string | null | undefined): void {
  if (url && url.startsWith("blob:")) {
    URL.revokeObjectURL(url);
  }
}

/**
 * Validate, materialize file bytes, decode with deterministic fallbacks,
 * normalize orientation/dimensions (<= 1280px), and produce a verified Cropper URL.
 */
export async function normalizeAvatarFile(
  file: File,
): Promise<NormalizedAvatarResult> {
  validateAvatarFile(file);

  if (typeof window === "undefined" || typeof document === "undefined") {
    throw new Error("Image processing is only available in the browser.");
  }

  const fileMime = normalizeDeclaredMime(file) || "unknown";
  logAvatarDiagnostics("normalize:start", {
    fileName: file.name,
    mimeType: fileMime,
    fileSize: file.size,
  });

  let currentStage = "file-read";
  let bitmap: ImageBitmap | null = null;
  let rawObjectUrl: string | null = null;
  let normalizedUrl: string | null = null;
  const canvas = document.createElement("canvas");

  try {
    const { blob: sourceBlob, detectedMime } = await materializeAvatarBlob(file);

    currentStage = "decode";
    let source: CanvasImageSource | null = null;
    let originalWidth = 0;
    let originalHeight = 0;
    let decodeMethod: "bitmap" | "html-image" = "bitmap";

    bitmap = await decodeWithImageBitmap(sourceBlob);
    if (bitmap) {
      source = bitmap;
      originalWidth = bitmap.width;
      originalHeight = bitmap.height;
    } else {
      decodeMethod = "html-image";
      try {
        rawObjectUrl = URL.createObjectURL(sourceBlob);
        const img = await loadAvatarImage(rawObjectUrl);
        source = img;
        originalWidth = img.naturalWidth || img.width;
        originalHeight = img.naturalHeight || img.height;
      } catch (blobErr) {
        if (rawObjectUrl) {
          revokeAvatarObjectUrl(rawObjectUrl);
          rawObjectUrl = null;
        }
        try {
          const dataUrl = await readBlobAsDataUrl(sourceBlob);
          const img = await loadAvatarImage(dataUrl);
          source = img;
          originalWidth = img.naturalWidth || img.width;
          originalHeight = img.naturalHeight || img.height;
        } catch {
          throw blobErr instanceof Error
            ? new Error(
                `Could not load selected image (stage: decode). Try another JPEG, PNG, or WebP photo.`,
              )
            : new Error(
                "Could not load selected image (stage: decode). Try another JPEG, PNG, or WebP photo.",
              );
        }
      }
    }

    currentStage = "normalize";
    const { width, height } = computeNormalizedDimensions(
      originalWidth,
      originalHeight,
    );

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas image processing is unavailable (stage: normalize).");
    }

    const preserveAlpha =
      fileMayHaveTransparency(file, detectedMime) && hasTransparentPixels(source);
    const outputMime = preserveAlpha ? "image/png" : "image/jpeg";

    if (!preserveAlpha) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, width, height);

    // Release full-resolution decode buffers immediately after drawing.
    bitmap?.close?.();
    bitmap = null;
    if (rawObjectUrl) {
      revokeAvatarObjectUrl(rawObjectUrl);
      rawObjectUrl = null;
    }

    const normalizedBlob = await canvasToBlob(
      canvas,
      outputMime,
      NORMALIZE_QUALITY,
    );

    currentStage = "verify";
    normalizedUrl = URL.createObjectURL(normalizedBlob);
    try {
      await loadAvatarImage(normalizedUrl);
    } catch {
      revokeAvatarObjectUrl(normalizedUrl);
      normalizedUrl = null;
      // Fallback for WebViews/PWAs where freshly created blob: URLs fail in <img> on first load.
      const fallbackDataUrl = await readBlobAsDataUrl(normalizedBlob);
      await loadAvatarImage(fallbackDataUrl);
      normalizedUrl = fallbackDataUrl;
    }

    const result: NormalizedAvatarResult = {
      objectUrl: normalizedUrl,
      width,
      height,
      originalWidth,
      originalHeight,
      mimeType: normalizedBlob.type || outputMime,
      byteSize: normalizedBlob.size,
      decodeMethod,
    };

    normalizedUrl = null;
    logAvatarDiagnostics("normalize:ready", {
      fileName: file.name,
      decodeMethod: result.decodeMethod,
      originalWidth: result.originalWidth,
      originalHeight: result.originalHeight,
      normalizedWidth: result.width,
      normalizedHeight: result.height,
      outputMime: result.mimeType,
      normalizedBytes: result.byteSize,
    });

    return result;
  } catch (err) {
    revokeAvatarObjectUrl(normalizedUrl);
    const reason = err instanceof Error ? err.message : "Unknown error";
    logAvatarDiagnostics("normalize:error", {
      fileName: file.name,
      mimeType: fileMime,
      fileSize: file.size,
      stage: currentStage,
      error: reason,
    });
    if (err instanceof Error) {
      throw err;
    }
    throw new Error(
      `Could not load selected image (stage: ${currentStage}). Try another JPEG, PNG, or WebP photo.`,
    );
  } finally {
    bitmap?.close?.();
    revokeAvatarObjectUrl(rawObjectUrl);
    canvas.width = 0;
    canvas.height = 0;
  }
}

function encodeAvatarCanvas(canvas: HTMLCanvasElement): string {
  const webpDataUrl = canvas.toDataURL("image/webp", 0.85);
  if (webpDataUrl.startsWith("data:image/webp")) {
    if (webpDataUrl.length <= MAX_DATA_URL_LENGTH) {
      return webpDataUrl;
    }
    return canvas.toDataURL("image/webp", 0.68);
  }

  const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.85);
  if (jpegDataUrl.length <= MAX_DATA_URL_LENGTH) {
    return jpegDataUrl;
  }
  return canvas.toDataURL("image/jpeg", 0.68);
}

export async function createCroppedAvatarDataUrl(
  imageSrc: string,
  croppedAreaPixels: AvatarCropArea,
): Promise<string> {
  const img = await loadAvatarImage(imageSrc);
  const sourceWidth = img.naturalWidth || img.width;
  const sourceHeight = img.naturalHeight || img.height;

  if (!sourceWidth || !sourceHeight) {
    throw new Error("Selected image has invalid dimensions.");
  }

  const safeX = Math.max(0, Math.min(Math.round(croppedAreaPixels.x), sourceWidth - 1));
  const safeY = Math.max(0, Math.min(Math.round(croppedAreaPixels.y), sourceHeight - 1));
  const safeWidth = Math.max(
    1,
    Math.min(Math.round(croppedAreaPixels.width), sourceWidth - safeX),
  );
  const safeHeight = Math.max(
    1,
    Math.min(Math.round(croppedAreaPixels.height), sourceHeight - safeY),
  );

  const canvas = document.createElement("canvas");
  canvas.width = TARGET_AVATAR_SIZE;
  canvas.height = TARGET_AVATAR_SIZE;

  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas image processing is unavailable.");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      img,
      safeX,
      safeY,
      safeWidth,
      safeHeight,
      0,
      0,
      TARGET_AVATAR_SIZE,
      TARGET_AVATAR_SIZE,
    );

    return encodeAvatarCanvas(canvas);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function processUploadedAvatarFile(file: File): Promise<string> {
  const normalized = await normalizeAvatarFile(file);

  try {
    const cropSize = Math.min(normalized.width, normalized.height);
    const offsetX = Math.floor((normalized.width - cropSize) / 2);
    const offsetY = Math.floor((normalized.height - cropSize) / 2);

    return await createCroppedAvatarDataUrl(normalized.objectUrl, {
      x: offsetX,
      y: offsetY,
      width: cropSize,
      height: cropSize,
    });
  } finally {
    revokeAvatarObjectUrl(normalized.objectUrl);
  }
}
