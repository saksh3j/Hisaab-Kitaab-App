import { describe, expect, it } from "vitest";
import {
  AVATAR_PRESETS,
  getDefaultAvatarForName,
  getNiceAvatarConfig,
  validateAvatarFile,
} from "../lib/avatar";
import {
  type AppState,
  createBackup,
  parseBackupWithPreferences,
} from "../lib/store";

describe("Avatar Upload Validation & Persistence", () => {
  it("accepts valid JPEG, PNG, and WebP files under 10 MB", () => {
    const jpeg = new File([new Uint8Array(1024)], "photo.jpg", {
      type: "image/jpeg",
    });
    const png = new File([new Uint8Array(1024)], "photo.png", {
      type: "image/png",
    });
    const webp = new File([new Uint8Array(1024)], "photo.webp", {
      type: "image/webp",
    });

    expect(() => validateAvatarFile(jpeg)).not.toThrow();
    expect(() => validateAvatarFile(png)).not.toThrow();
    expect(() => validateAvatarFile(webp)).not.toThrow();
  });

  it("rejects unsupported file types, empty files, and oversized files", () => {
    const gif = new File([new Uint8Array(512)], "anim.gif", {
      type: "image/gif",
    });
    const empty = new File([], "empty.png", { type: "image/png" });
    const huge = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "huge.jpg", {
      type: "image/jpeg",
    });

    expect(() => validateAvatarFile(gif)).toThrow(/JPEG, PNG, or WebP/i);
    expect(() => validateAvatarFile(empty)).toThrow(/empty/i);
    expect(() => validateAvatarFile(huge)).toThrow(/10 MB/i);
  });

  it("accepts supported image extensions when mobile providers omit MIME metadata", () => {
    const jpeg = new File([new Uint8Array(512)], "camera-photo.jpg", { type: "" });
    const png = new File([new Uint8Array(512)], "camera-photo.png", { type: "" });
    const webp = new File([new Uint8Array(512)], "camera-photo.webp", { type: "" });

    expect(() => validateAvatarFile(jpeg)).not.toThrow();
    expect(() => validateAvatarFile(png)).not.toThrow();
    expect(() => validateAvatarFile(webp)).not.toThrow();
  });

  it("does not trust a supported extension when the browser reports an unsupported MIME type", () => {
    const unsupported = new File([new Uint8Array(512)], "photo.jpg", {
      type: "image/heic",
    });

    expect(() => validateAvatarFile(unsupported)).toThrow(/JPEG, PNG, or WebP/i);
  });

  it("preserves cropped WebP and JPEG avatar data URLs through Backup & Restore", () => {
    const croppedUserAvatar = {
      kind: "upload" as const,
      dataUrl: "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=",
    };
    const croppedMemberAvatar = {
      kind: "upload" as const,
      dataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/",
    };
    const presetAvatar = getDefaultAvatarForName("Aarav");

    const state: AppState = {
      userName: "Saksham",
      userAvatar: croppedUserAvatar,
      activeBookId: "book-1",
      books: [
        {
          id: "book-1",
          name: "Main Hisaab",
          createdAt: "2026-12-01T00:00:00.000Z",
          members: [
            {
              id: "m-1",
              name: "Rahul",
              avatar: croppedMemberAvatar,
              transactions: [],
            },
            {
              id: "m-2",
              name: "Aarav",
              avatar: presetAvatar,
              transactions: [],
            },
          ],
        },
      ],
    };

    const json = createBackup(state, { theme: "dark" });
    const restored = parseBackupWithPreferences(json);

    expect(restored).not.toBeNull();
    expect(restored?.state.userAvatar).toEqual(croppedUserAvatar);
    expect(restored?.state.books[0].members[0].avatar).toEqual(
      croppedMemberAvatar,
    );
    expect(restored?.state.books[0].members[1].avatar).toEqual(presetAvatar);
  });
});

describe("React Nice Avatar Gallery Variety & Compatibility", () => {
  const validSex = new Set(["man", "woman"]);
  const validEar = new Set(["small", "big"]);
  const validHair = new Set([
    "normal",
    "thick",
    "mohawk",
    "womanLong",
    "womanShort",
  ]);
  const validHat = new Set(["none", "beanie", "turban"]);
  const validEye = new Set(["circle", "oval", "smile"]);
  const validGlasses = new Set(["none", "round", "square"]);
  const validNose = new Set(["short", "long", "round"]);
  const validMouth = new Set(["laugh", "smile", "peace"]);
  const validShirt = new Set(["hoody", "short", "polo"]);
  const validEyebrow = new Set(["up", "upWoman"]);

  it("provides 35–40 avatars matching the target demographic distribution", () => {
    expect(AVATAR_PRESETS.length).toBeGreaterThanOrEqual(35);
    expect(AVATAR_PRESETS.length).toBeLessThanOrEqual(40);

    const configs = AVATAR_PRESETS.map((id) => ({
      id,
      config: getNiceAvatarConfig(id, "#ede9fe"),
    }));

    const youngMales = configs.filter(
      (c) => c.config.sex === "man" && c.id !== "Vikram",
    );
    const youngFemales = configs.filter(
      (c) => c.config.sex === "woman" && c.id !== "Savitri",
    );
    const olderMales = configs.filter((c) => c.id === "Vikram");
    const olderFemales = configs.filter((c) => c.id === "Savitri");

    expect(youngMales.length).toBe(27);
    expect(youngFemales.length).toBe(10);
    expect(olderMales.length).toBe(1);
    expect(olderFemales.length).toBe(1);
  });

  it("uses only valid react-nice-avatar properties with zero duplicate character designs", () => {
    const signatures = new Set<string>();

    for (const id of AVATAR_PRESETS) {
      const cfg = getNiceAvatarConfig(id, "#dbeafe");

      expect(validSex.has(cfg.sex)).toBe(true);
      expect(validEar.has(cfg.earSize)).toBe(true);
      expect(validHair.has(cfg.hairStyle)).toBe(true);
      expect(validHat.has(cfg.hatStyle)).toBe(true);
      expect(validEye.has(cfg.eyeStyle)).toBe(true);
      expect(validGlasses.has(cfg.glassesStyle)).toBe(true);
      expect(validNose.has(cfg.noseStyle)).toBe(true);
      expect(validMouth.has(cfg.mouthStyle)).toBe(true);
      expect(validShirt.has(cfg.shirtStyle)).toBe(true);
      expect(validEyebrow.has(cfg.eyeBrowStyle)).toBe(true);

      const headSignature =
        cfg.hatStyle === "none"
          ? `${cfg.hairStyle}:${cfg.hairColorRandom}`
          : cfg.hatStyle;

      const structuralSignature = [
        cfg.sex,
        headSignature,
        cfg.glassesStyle,
        cfg.eyeStyle,
        cfg.mouthStyle,
        cfg.shirtStyle,
      ].join("|");

      expect(signatures.has(structuralSignature)).toBe(false);
      signatures.add(structuralSignature);
    }
  });

  it("preserves legacy preset IDs so existing saved avatars do not break", () => {
    const priya = getNiceAvatarConfig("Priya", "#d1fae5");
    const zoya = getNiceAvatarConfig("Zoya", "#ffe4e6");

    expect(priya.sex).toBe("woman");
    expect(priya.shirtColor).toBe("#06B6D4");
    expect(zoya.sex).toBe("woman");
    expect(zoya.hatStyle).toBe("turban");
  });
});
