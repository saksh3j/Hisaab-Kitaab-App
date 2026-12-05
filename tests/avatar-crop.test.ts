import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AVATAR_OPEN_FILE_PICKER_OPTIONS,
  AVATAR_PRESETS,
  canInteractWithCropper,
  computeNormalizedDimensions,
  createCroppedAvatarDataUrl,
  getAvatarPickerCapabilities,
  getDefaultAvatarForName,
  getNiceAvatarConfig,
  loadAvatarImage,
  normalizeAvatarFile,
  pickAvatarFileWithFileSystemAccess,
  processUploadedAvatarFile,
  revokeAvatarObjectUrl,
  validateAvatarFile,
} from "../lib/avatar";
import {
  type AppState,
  createBackup,
  parseBackupWithPreferences,
} from "../lib/store";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setupBrowserImageMocks(options?: {
  imgWidth?: number;
  imgHeight?: number;
  decodeRejects?: boolean;
  loadFails?: boolean;
  blobUrlFails?: boolean;
  fileReaderBehavior?: "normal" | "error" | "abort";
  fileReaderArrayBufferBytes?: Uint8Array | null;
  transparentAlpha?: boolean;
  bitmapSupport?: "options" | "single-arg" | "none";
  bitmapWidth?: number;
  bitmapHeight?: number;
}) {
  const {
    imgWidth = 4000,
    imgHeight = 3000,
    decodeRejects = false,
    loadFails = false,
    blobUrlFails = false,
    fileReaderBehavior = "normal",
    fileReaderArrayBufferBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]),
    transparentAlpha = false,
    bitmapSupport = "options",
    bitmapWidth = 4000,
    bitmapHeight = 3000,
  } = options ?? {};

  const createdCanvases: Array<{ width: number; height: number }> = [];
  const drawCalls: Array<{
    dx: number;
    dy: number;
    dw: number;
    dh: number;
    sx?: number;
    sy?: number;
    sw?: number;
    sh?: number;
  }> = [];
  const encodedMimes: string[] = [];
  const revokedUrls: string[] = [];
  let urlCounter = 0;

  const createObjectURL = vi.fn(() => `blob:mock-${++urlCounter}`);
  const revokeObjectURL = vi.fn((url: string) => {
    revokedUrls.push(url);
  });

  vi.stubGlobal("URL", {
    createObjectURL,
    revokeObjectURL,
  });

  class MockFileReader {
    result: string | ArrayBuffer | null = null;
    error: DOMException | null = null;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onabort: (() => void) | null = null;

    readAsDataURL(blob: Blob) {
      queueMicrotask(() => {
        if (fileReaderBehavior === "abort") {
          this.onabort?.();
          return;
        }
        if (loadFails || fileReaderBehavior === "error") {
          this.error = new DOMException("Data URL read failed", "NotReadableError");
          this.onerror?.();
          return;
        }
        const mime = blob.type || "image/jpeg";
        this.result = `data:${mime};base64,AAAA`;
        this.onload?.();
      });
    }

    readAsArrayBuffer() {
      queueMicrotask(() => {
        if (fileReaderBehavior === "abort") {
          this.onabort?.();
          return;
        }
        if (loadFails || fileReaderBehavior === "error") {
          this.error = new DOMException("ArrayBuffer read failed", "NotReadableError");
          this.onerror?.();
          return;
        }
        if (!fileReaderArrayBufferBytes) {
          this.result = new ArrayBuffer(0);
        } else {
          const copy = new Uint8Array(fileReaderArrayBufferBytes.length);
          copy.set(fileReaderArrayBufferBytes);
          this.result = copy.buffer;
        }
        this.onload?.();
      });
    }
  }

  vi.stubGlobal("FileReader", MockFileReader);

  class MockImage {
    decoding = "auto";
    complete = false;
    naturalWidth = 0;
    naturalHeight = 0;
    width = 0;
    height = 0;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    private _src = "";

    get src() {
      return this._src;
    }

    set src(value: string) {
      this._src = value;
      queueMicrotask(() => {
        if (loadFails || (blobUrlFails && value.startsWith("blob:"))) {
          this.complete = true;
          this.onerror?.();
          return;
        }
        this.complete = true;
        this.naturalWidth = imgWidth;
        this.naturalHeight = imgHeight;
        this.width = imgWidth;
        this.height = imgHeight;
        this.onload?.();
      });
    }

    decode() {
      return new Promise<void>((resolve, reject) => {
        queueMicrotask(() => {
          if (loadFails || decodeRejects || (blobUrlFails && this._src.startsWith("blob:"))) {
            reject(new Error("decode() rejected"));
            return;
          }
          this.naturalWidth = imgWidth;
          this.naturalHeight = imgHeight;
          this.width = imgWidth;
          this.height = imgHeight;
          resolve();
        });
      });
    }
  }

  vi.stubGlobal("window", { Image: MockImage });

  const createElement = vi.fn((tag: string) => {
    if (tag !== "canvas") return {};
    const canvasObj = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({
        fillStyle: "",
        imageSmoothingEnabled: false,
        imageSmoothingQuality: "low",
        clearRect: vi.fn(),
        fillRect: vi.fn(),
        drawImage: vi.fn((...args: unknown[]) => {
          if (args.length === 9) {
            drawCalls.push({
              sx: Number(args[1]),
              sy: Number(args[2]),
              sw: Number(args[3]),
              sh: Number(args[4]),
              dx: Number(args[5]),
              dy: Number(args[6]),
              dw: Number(args[7]),
              dh: Number(args[8]),
            });
          } else {
            drawCalls.push({
              dx: Number(args[1]),
              dy: Number(args[2]),
              dw: Number(args[3]),
              dh: Number(args[4]),
            });
          }
        }),
        getImageData: vi.fn(() => ({
          data: transparentAlpha
            ? new Uint8ClampedArray([255, 255, 255, 0])
            : new Uint8ClampedArray([255, 255, 255, 255]),
        })),
      })),
      toBlob: vi.fn((cb: (blob: Blob | null) => void, mime = "image/jpeg") => {
        encodedMimes.push(mime);
        cb(new Blob([new Uint8Array(128)], { type: mime }));
      }),
      toDataURL: vi.fn((mime = "image/webp") => {
        encodedMimes.push(mime);
        return `data:${mime};base64,AAAA`;
      }),
    };
    createdCanvases.push(canvasObj);
    return canvasObj;
  });

  vi.stubGlobal("document", { createElement });

  const bitmapClose = vi.fn();
  const bitmapCalls: Array<unknown[]> = [];

  if (bitmapSupport === "none") {
    vi.stubGlobal("createImageBitmap", undefined);
  } else {
    const mockCreateImageBitmap = vi.fn(async (...args: unknown[]) => {
      bitmapCalls.push(args);
      if (bitmapSupport === "single-arg" && args.length > 1) {
        throw new TypeError("Options not supported");
      }
      if (loadFails) {
        throw new Error("Corrupt bitmap");
      }
      return {
        width: bitmapWidth,
        height: bitmapHeight,
        close: bitmapClose,
      };
    });
    vi.stubGlobal("createImageBitmap", mockCreateImageBitmap);
  }

  return {
    bitmapCalls,
    bitmapClose,
    createdCanvases,
    createObjectURL,
    drawCalls,
    encodedMimes,
    revokeObjectURL,
    revokedUrls,
  };
}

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

  it("accepts supported extensions when mobile providers omit MIME metadata", () => {
    const jpeg = new File([new Uint8Array(512)], "camera-photo.jpg", { type: "" });
    const png = new File([new Uint8Array(512)], "camera-photo.png", { type: "" });
    const webp = new File([new Uint8Array(512)], "camera-photo.webp", { type: "" });

    expect(() => validateAvatarFile(jpeg)).not.toThrow();
    expect(() => validateAvatarFile(png)).not.toThrow();
    expect(() => validateAvatarFile(webp)).not.toThrow();
  });

  it("rejects unsupported MIME types even when the filename has a supported extension", () => {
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

describe("Mobile Image Normalization & Object URL Lifecycle", () => {
  it("downscales large landscape and portrait images to <= 1280px without upscaling small images", () => {
    expect(computeNormalizedDimensions(4000, 3000)).toEqual({
      width: 1280,
      height: 960,
    });
    expect(computeNormalizedDimensions(3000, 4000)).toEqual({
      width: 960,
      height: 1280,
    });
    expect(computeNormalizedDimensions(640, 480)).toEqual({
      width: 640,
      height: 480,
    });
    expect(() => computeNormalizedDimensions(0, 100)).toThrow(/invalid dimensions/i);
  });

  it("normalizes 12MP+ photos via createImageBitmap with orientation and releases buffers", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "options",
      bitmapWidth: 4032,
      bitmapHeight: 3024,
      imgWidth: 1280,
      imgHeight: 960,
    });

    const file = new File([new Uint8Array(2048)], "12mp.jpg", {
      type: "image/jpeg",
    });

    const result = await normalizeAvatarFile(file);

    expect(mocks.bitmapCalls[0]?.[1]).toEqual({ imageOrientation: "from-image" });
    expect(mocks.bitmapClose).toHaveBeenCalledTimes(1);
    expect(result.width).toBe(1280);
    expect(result.height).toBe(960);
    expect(result.originalWidth).toBe(4032);
    expect(result.originalHeight).toBe(3024);
    expect(result.decodeMethod).toBe("bitmap");
    expect(result.mimeType).toBe("image/jpeg");
    expect(result.objectUrl).toBe("blob:mock-1");
    expect(mocks.createdCanvases[0].width).toBe(0);
    expect(mocks.createdCanvases[0].height).toBe(0);
    expect(mocks.revokedUrls).toEqual([]);
  });

  it("falls back to single-argument createImageBitmap and preserves PNG transparency", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "single-arg",
      bitmapWidth: 1600,
      bitmapHeight: 1600,
      imgWidth: 1280,
      imgHeight: 1280,
      transparentAlpha: true,
    });

    const file = new File([new Uint8Array(1024)], "logo.png", {
      type: "image/png",
    });

    const result = await normalizeAvatarFile(file);

    expect(mocks.bitmapCalls).toHaveLength(2);
    expect(mocks.bitmapCalls[1]).toHaveLength(1);
    expect(result.width).toBe(1280);
    expect(result.height).toBe(1280);
    expect(result.mimeType).toBe("image/png");
  });

  it("falls back to HTMLImageElement load event when createImageBitmap is unavailable and decode() rejects", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "none",
      decodeRejects: true,
      imgWidth: 2560,
      imgHeight: 1920,
    });

    const file = new File([new Uint8Array(1024)], "safari-photo.jpg", {
      type: "image/jpeg",
    });

    const result = await normalizeAvatarFile(file);

    expect(result.decodeMethod).toBe("html-image");
    expect(result.width).toBe(1280);
    expect(result.height).toBe(960);
    // Raw object URL (blob:mock-1) must be revoked after drawing; normalized URL (blob:mock-2) stays alive for Cropper.
    expect(mocks.revokedUrls).toEqual(["blob:mock-1"]);
    expect(result.objectUrl).toBe("blob:mock-2");
  });

  it("revokes object URLs and throws a clear error for unreadable/corrupt images", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "none",
      loadFails: true,
    });

    const file = new File([new Uint8Array(256)], "corrupt.jpg", {
      type: "image/jpeg",
    });

    await expect(normalizeAvatarFile(file)).rejects.toThrow(
      /Could not load selected image/i,
    );
    expect(mocks.revokedUrls).toEqual(["blob:mock-1"]);
  });

  it("loads image safely via loadAvatarImage when decode() rejects before onload", async () => {
    setupBrowserImageMocks({
      decodeRejects: true,
      imgWidth: 800,
      imgHeight: 600,
    });

    const img = await loadAvatarImage("blob:test-src");
    expect(img.naturalWidth).toBe(800);
    expect(img.naturalHeight).toBe(600);
  });

  it("crops using normalized coordinates and outputs 288x288 avatar data URLs while revoking temporary URLs", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "options",
      bitmapWidth: 2560,
      bitmapHeight: 1920,
      imgWidth: 1280,
      imgHeight: 960,
    });

    const croppedDataUrl = await createCroppedAvatarDataUrl("blob:normalized", {
      x: 160,
      y: 0,
      width: 960,
      height: 960,
    });

    expect(croppedDataUrl.startsWith("data:image/webp;base64,")).toBe(true);
    expect(mocks.drawCalls[0]).toEqual({
      sx: 160,
      sy: 0,
      sw: 960,
      sh: 960,
      dx: 0,
      dy: 0,
      dw: 288,
      dh: 288,
    });

    const file = new File([new Uint8Array(1024)], "portrait.jpg", {
      type: "image/jpeg",
    });
    const uploadedDataUrl = await processUploadedAvatarFile(file);
    expect(uploadedDataUrl.startsWith("data:image/webp;base64,")).toBe(true);
    expect(mocks.revokedUrls).toContain("blob:mock-1");
  });

  it("recovers via FileReader data URL when mobile WebView rejects blob: URLs on first load", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "none",
      blobUrlFails: true,
      imgWidth: 1600,
      imgHeight: 1200,
    });

    const jpegHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const file = new File([jpegHeader], "first-pick.jpg", { type: "" });

    const result = await normalizeAvatarFile(file);

    expect(result.decodeMethod).toBe("html-image");
    expect(result.width).toBe(1280);
    expect(result.height).toBe(960);
    expect(result.objectUrl.startsWith("data:image/jpeg;base64,")).toBe(true);
    expect(mocks.revokedUrls).toEqual(["blob:mock-1", "blob:mock-2"]);
  });

  it("succeeds on very first selection for JPEG, PNG, and WebP even when decode() rejects", async () => {
    setupBrowserImageMocks({
      bitmapSupport: "none",
      decodeRejects: true,
      imgWidth: 1000,
      imgHeight: 1000,
    });

    const files = [
      new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "a.jpg", {
        type: "image/jpeg",
      }),
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], "b.png", {
        type: "image/png",
      }),
      new File(
        [new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])],
        "c.webp",
        { type: "image/webp" },
      ),
    ];

    for (const file of files) {
      const result = await normalizeAvatarFile(file);
      expect(result.width).toBe(1000);
      expect(result.height).toBe(1000);
      expect(result.objectUrl).toMatch(/^blob:mock-/);
    }
  });

  it("only revokes blob: URLs in revokeAvatarObjectUrl", () => {
    const mocks = setupBrowserImageMocks();

    revokeAvatarObjectUrl("blob:mock-99");
    revokeAvatarObjectUrl("data:image/jpeg;base64,AAAA");
    revokeAvatarObjectUrl(null);
    revokeAvatarObjectUrl(undefined);

    expect(mocks.revokedUrls).toEqual(["blob:mock-99"]);
  });

  it("recovers via FileReader.readAsArrayBuffer when File.arrayBuffer() rejects or returns 0 bytes", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "options",
      bitmapWidth: 2048,
      bitmapHeight: 1536,
      imgWidth: 1280,
      imgHeight: 960,
    });
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "camera.jpg", {
      type: "image/jpeg",
    });
    vi.spyOn(file, "arrayBuffer").mockRejectedValue(
      new DOMException("Content URI read failed", "NotReadableError"),
    );

    const result = await normalizeAvatarFile(file);

    expect(result.width).toBe(1280);
    expect(result.height).toBe(960);
    expect(result.objectUrl).toBe("blob:mock-1");
    expect(mocks.bitmapCalls).toHaveLength(1);

    const zeroBufFile = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "camera2.jpg", {
      type: "image/jpeg",
    });
    vi.spyOn(zeroBufFile, "arrayBuffer").mockResolvedValue(new ArrayBuffer(0));
    const result2 = await normalizeAvatarFile(zeroBufFile);
    expect(result2.objectUrl).toBe("blob:mock-2");
  });

  it("recovers via file.stream() when both arrayBuffer() and FileReader fail with NotReadableError", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "options",
      bitmapWidth: 2048,
      bitmapHeight: 1536,
      imgWidth: 1280,
      imgHeight: 960,
      fileReaderBehavior: "error",
    });

    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "stream-ok.jpg", {
      type: "image/jpeg",
    });
    vi.spyOn(file, "arrayBuffer").mockRejectedValue(
      new DOMException("NotReadableError", "NotReadableError"),
    );

    const chunkA = new Uint8Array([0xff, 0xd8]);
    const chunkB = new Uint8Array([0xff, 0xe0]);
    let idx = 0;
    const cancelSpy = vi.fn(async () => {});
    const releaseSpy = vi.fn();
    vi.spyOn(file, "stream").mockReturnValue({
      getReader: () => ({
        read: async () => {
          if (idx === 0) {
            idx += 1;
            return { done: false, value: chunkA };
          }
          if (idx === 1) {
            idx += 1;
            return { done: false, value: chunkB };
          }
          return { done: true, value: undefined };
        },
        cancel: cancelSpy,
        releaseLock: releaseSpy,
      }),
    } as unknown as ReturnType<File["stream"]>);

    const result = await normalizeAvatarFile(file);

    expect(result.width).toBe(1280);
    expect(result.height).toBe(960);
    expect(result.decodeMethod).toBe("bitmap");
    expect(result.objectUrl).toBe("blob:mock-1");
    expect(mocks.bitmapCalls[0]?.[0]).toBeInstanceOf(Blob);
    expect(releaseSpy).toHaveBeenCalledTimes(1);
  });

  it("recovers via createImageBitmap(file) when all byte-reading APIs fail with NotReadableError", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "options",
      bitmapWidth: 2400,
      bitmapHeight: 1800,
      imgWidth: 1280,
      imgHeight: 960,
      fileReaderBehavior: "error",
    });

    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "android-content.jpg", {
      type: "image/jpeg",
    });
    vi.spyOn(file, "arrayBuffer").mockRejectedValue(
      new DOMException(
        "The requested file could not be read, typically due to permission problems that have occurred after a reference to a file was acquired.",
        "NotReadableError",
      ),
    );
    vi.spyOn(file, "stream").mockImplementation(() => {
      throw new DOMException("Stream NotReadableError", "NotReadableError");
    });

    const result = await normalizeAvatarFile(file);

    expect(result.decodeMethod).toBe("bitmap");
    expect(result.width).toBe(1280);
    expect(result.height).toBe(960);
    expect(mocks.bitmapCalls[0]?.[0]).toBe(file);
    expect(mocks.bitmapClose).toHaveBeenCalledTimes(1);
    expect(result.objectUrl).toBe("blob:mock-1");
  });

  it("recovers via URL.createObjectURL(file) and HTMLImageElement when byte APIs and createImageBitmap fail", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "none",
      imgWidth: 1600,
      imgHeight: 1200,
      fileReaderBehavior: "error",
    });

    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "android-gallery.jpg", {
      type: "image/jpeg",
    });
    vi.spyOn(file, "arrayBuffer").mockRejectedValue(
      new DOMException("NotReadableError", "NotReadableError"),
    );
    vi.spyOn(file, "stream").mockReturnValue({
      getReader: () => ({
        read: async () => {
          throw new DOMException("NotReadableError", "NotReadableError");
        },
        cancel: async () => {},
        releaseLock: () => {},
      }),
    } as unknown as ReturnType<File["stream"]>);

    // Selection 1: recovers via URL.createObjectURL(file) -> HTMLImageElement -> canvas.
    const firstResult = await normalizeAvatarFile(file);
    expect(firstResult.decodeMethod).toBe("html-image");
    expect(firstResult.width).toBe(1280);
    expect(firstResult.height).toBe(960);
    expect(mocks.revokedUrls).toEqual(["blob:mock-1"]);
    expect(firstResult.objectUrl).toBe("blob:mock-2");

    // Selection 2 of the exact same File continues to succeed cleanly.
    const secondResult = await normalizeAvatarFile(file);
    expect(secondResult.width).toBe(1280);
    expect(secondResult.objectUrl).toBe("blob:mock-4");
  });

  it("reports an actionable access error with preserved cause when all byte-read and native decode paths fail", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "none",
      loadFails: true,
      fileReaderBehavior: "error",
    });
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff])], "blocked.jpg", {
      type: "image/jpeg",
    });
    const notReadable = new DOMException(
      "The requested file could not be read, typically due to permission problems that have occurred after a reference to a file was acquired.",
      "NotReadableError",
    );
    vi.spyOn(file, "arrayBuffer").mockRejectedValue(notReadable);
    vi.spyOn(file, "stream").mockImplementation(() => {
      throw notReadable;
    });

    let caught: unknown;
    try {
      await normalizeAvatarFile(file);
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).message).toMatch(/could not access the selected photo/i);
    expect((caught as Error & { cause?: unknown }).cause).toBe(notReadable);
    expect(mocks.revokedUrls).toEqual(["blob:mock-1"]);
  });

  it("cancels an earlier attempt without leaking URLs when a concurrent selection supersedes it", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "options",
      bitmapWidth: 1600,
      bitmapHeight: 1200,
      imgWidth: 1280,
      imgHeight: 960,
    });

    let releaseStaleRead!: () => void;
    const staleFile = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "stale.jpg", {
      type: "image/jpeg",
    });
    vi.spyOn(staleFile, "arrayBuffer").mockImplementation(
      () =>
        new Promise<ArrayBuffer>((resolve) => {
          releaseStaleRead = () => resolve(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]).buffer);
        }),
    );

    const freshFile = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "fresh.jpg", {
      type: "image/jpeg",
    });

    let currentAttempt = 1;
    const stalePromise = normalizeAvatarFile(staleFile, {
      attemptId: 1,
      isCancelled: () => currentAttempt !== 1,
    });

    currentAttempt = 2;
    const freshResult = await normalizeAvatarFile(freshFile, {
      attemptId: 2,
      isCancelled: () => currentAttempt !== 2,
    });

    releaseStaleRead();
    await expect(stalePromise).rejects.toThrow(/cancelled/i);
    expect(freshResult.objectUrl).toBe("blob:mock-1");
    expect(mocks.createObjectURL).toHaveBeenCalledTimes(1);
  });

  it("handles stale or cancelled upload attempts cleanly without leaking URLs", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "options",
      bitmapWidth: 2000,
      bitmapHeight: 1500,
    });
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "stale.jpg", {
      type: "image/jpeg",
    });

    let cancelled = false;
    vi.spyOn(file, "arrayBuffer").mockImplementation(async () => {
      cancelled = true; // Simulate newer selection or component unmount during read
      return new Uint8Array([0xff, 0xd8, 0xff, 0xe0]).buffer;
    });

    await expect(
      normalizeAvatarFile(file, {
        attemptId: 42,
        isCancelled: () => cancelled,
      }),
    ).rejects.toThrow(/cancelled/i);
    expect(mocks.createObjectURL).not.toHaveBeenCalled();
  });

  it("gates cropper touch interaction based on media load status and applying state", () => {
    expect(canInteractWithCropper("loaded", false)).toBe(true);
    expect(canInteractWithCropper("loading", false)).toBe(false);
    expect(canInteractWithCropper("error", false)).toBe(false);
    expect(canInteractWithCropper("loaded", true)).toBe(false);
  });

  it("handles FileReader abort and error cleanly without hanging or leaking URLs", async () => {
    const abortMocks = setupBrowserImageMocks({
      bitmapSupport: "none",
      blobUrlFails: true,
      fileReaderBehavior: "abort",
    });
    const jpeg = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "photo.jpg", {
      type: "image/jpeg",
    });

    await expect(normalizeAvatarFile(jpeg)).rejects.toThrow(/stage: decode/i);
    expect(abortMocks.revokedUrls).toEqual(["blob:mock-1"]);

    const errorMocks = setupBrowserImageMocks({
      bitmapSupport: "none",
      blobUrlFails: true,
      fileReaderBehavior: "error",
    });
    await expect(normalizeAvatarFile(jpeg)).rejects.toThrow(/stage: decode/i);
    expect(errorMocks.revokedUrls).toEqual(["blob:mock-1"]);
  });

  it("rejects arbitrary binary bytes, unsupported magic bytes, and MIME-vs-magic mismatches", async () => {
    setupBrowserImageMocks({ bitmapSupport: "options" });

    const randomBinaryWithEmptyMime = new File(
      [new Uint8Array([0x01, 0x02, 0x03, 0x04, 0x05])],
      "payload.jpg",
      { type: "" },
    );
    await expect(normalizeAvatarFile(randomBinaryWithEmptyMime)).rejects.toThrow(
      /not a recognized JPEG, PNG, or WebP/i,
    );

    const gifSpoofedAsJpg = new File(
      [new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00])],
      "fake.jpg",
      { type: "image/jpeg" },
    );
    await expect(normalizeAvatarFile(gifSpoofedAsJpg)).rejects.toThrow(
      /Unsupported file content/i,
    );

    const pdfSpoofedAsPng = new File(
      [new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])],
      "doc.png",
      { type: "image/png" },
    );
    await expect(normalizeAvatarFile(pdfSpoofedAsPng)).rejects.toThrow(
      /Unsupported file content/i,
    );

    const jpegBytesWithPngMime = new File(
      [new Uint8Array([0xff, 0xd8, 0xff, 0xe0])],
      "mismatch.png",
      { type: "image/png" },
    );
    await expect(normalizeAvatarFile(jpegBytesWithPngMime)).rejects.toThrow(
      /do not match its declared image type/i,
    );
  });

  it("supports rapid repeated selections and clean cancel/apply Object URL lifecycles", async () => {
    const mocks = setupBrowserImageMocks({
      bitmapSupport: "options",
      bitmapWidth: 2000,
      bitmapHeight: 1500,
      imgWidth: 1280,
      imgHeight: 960,
    });

    const photoA = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "a.jpg", {
      type: "image/jpeg",
    });
    const photoB = new File(
      [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
      "b.png",
      { type: "image/png" },
    );

    const first = await normalizeAvatarFile(photoA);
    revokeAvatarObjectUrl(first.objectUrl); // Simulate cancel

    const second = await normalizeAvatarFile(photoA); // Re-select same photo
    const third = await normalizeAvatarFile(photoB); // Immediately select different photo
    revokeAvatarObjectUrl(second.objectUrl);

    const cropped = await createCroppedAvatarDataUrl(third.objectUrl, {
      x: 160,
      y: 0,
      width: 960,
      height: 960,
    });
    revokeAvatarObjectUrl(third.objectUrl); // Simulate apply

    expect(cropped.startsWith("data:image/webp;base64,")).toBe(true);
    expect(mocks.revokedUrls).toEqual([
      first.objectUrl,
      second.objectUrl,
      third.objectUrl,
    ]);
  });

  it("defers file input value reset until after async normalization settles in AvatarPicker", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const pickerSource = fs.readFileSync(
      path.resolve(__dirname, "../components/avatar-picker.tsx"),
      "utf8",
    );

    const processIdx = pickerSource.indexOf("await processSelectedFile(");
    const finallyIdx = pickerSource.indexOf("} finally {", processIdx);
    const resetIdx = pickerSource.indexOf("input.value = \"\"", finallyIdx);

    expect(processIdx).toBeGreaterThan(-1);
    expect(finallyIdx).toBeGreaterThan(processIdx);
    expect(resetIdx).toBeGreaterThan(finallyIdx);
  });

  it("validates recovered canvas output signature against expected MIME", async () => {
    setupBrowserImageMocks({
      bitmapSupport: "options",
      bitmapWidth: 1600,
      bitmapHeight: 1200,
      fileReaderBehavior: "error",
    });

    // Override canvas.toBlob to produce PNG magic bytes while declared output is image/jpeg.
    const origCreateElement = document.createElement;
    vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
      const el = origCreateElement(tag) as unknown as HTMLCanvasElement;
      if (tag === "canvas") {
        (el as unknown as { toBlob: (cb: (b: Blob | null) => void, mime?: string) => void }).toBlob = (
          cb,
          mime = "image/jpeg",
        ) => {
          const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
          cb(new Blob([pngHeader], { type: mime }));
        };
      }
      return el;
    });

    const file = new File([new Uint8Array([0xff, 0xd8, 0xff])], "recovered.jpg", {
      type: "image/jpeg",
    });
    vi.spyOn(file, "arrayBuffer").mockRejectedValue(
      new DOMException("NotReadableError", "NotReadableError"),
    );
    vi.spyOn(file, "stream").mockImplementation(() => {
      throw new DOMException("NotReadableError", "NotReadableError");
    });

    await expect(normalizeAvatarFile(file)).rejects.toThrow(/stage: verify/i);
  });
});

describe("File System Access API Picker Integration", () => {
  it("selects file-system-access only in a secure context when showOpenFilePicker is supported", () => {
    const pickerFn = vi.fn();

    vi.stubGlobal("window", {
      isSecureContext: true,
      showOpenFilePicker: pickerFn,
    });
    expect(getAvatarPickerCapabilities()).toEqual({
      pickerType: "file-system-access",
      isSecureContext: true,
      hasShowOpenFilePicker: true,
      showOpenFilePicker: pickerFn,
    });

    vi.stubGlobal("window", {
      isSecureContext: false,
      showOpenFilePicker: pickerFn,
    });
    expect(getAvatarPickerCapabilities()).toEqual({
      pickerType: "html-input",
      isSecureContext: false,
      hasShowOpenFilePicker: true,
      showOpenFilePicker: pickerFn,
    });

    // iOS Safari / browsers without showOpenFilePicker fall back to html-input.
    vi.stubGlobal("window", {
      isSecureContext: true,
    });
    expect(getAvatarPickerCapabilities()).toEqual({
      pickerType: "html-input",
      isSecureContext: true,
      hasShowOpenFilePicker: false,
      showOpenFilePicker: undefined,
    });
  });

  it("handles native picker cancellation cleanly without errors", async () => {
    const abortPicker = vi.fn().mockRejectedValue(
      new DOMException("The user aborted a request.", "AbortError"),
    );
    await expect(pickAvatarFileWithFileSystemAccess(abortPicker, 1)).resolves.toEqual({
      status: "cancelled",
    });
    expect(abortPicker).toHaveBeenCalledWith(AVATAR_OPEN_FILE_PICKER_OPTIONS);

    const emptyPicker = vi.fn().mockResolvedValue([]);
    await expect(pickAvatarFileWithFileSystemAccess(emptyPicker, 2)).resolves.toEqual({
      status: "cancelled",
    });
  });

  it("reports stage: file-handle with preserved cause when fileHandle.getFile() fails", async () => {
    const permissionErr = new DOMException("Permission denied", "NotAllowedError");
    const pickerFn = vi.fn().mockResolvedValue([
      {
        getFile: vi.fn().mockRejectedValue(permissionErr),
      },
    ]);

    let caught: unknown;
    try {
      await pickAvatarFileWithFileSystemAccess(pickerFn, 3);
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).message).toMatch(/stage: file-handle/i);
    expect((caught as Error & { cause?: unknown }).cause).toBe(permissionErr);
  });

  it("reads, validates, and normalizes a JPEG returned via fileHandle.getFile()", async () => {
    setupBrowserImageMocks({
      bitmapSupport: "options",
      bitmapWidth: 2048,
      bitmapHeight: 1536,
      imgWidth: 1280,
      imgHeight: 960,
    });

    const validJpeg = new File(
      [new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])],
      "android-doc.jpg",
      { type: "image/jpeg" },
    );
    const pickerFn = vi.fn().mockResolvedValue([
      {
        getFile: vi.fn().mockResolvedValue(validJpeg),
      },
    ]);

    const picked = await pickAvatarFileWithFileSystemAccess(pickerFn, 4);
    expect(picked).toEqual({ status: "selected", file: validJpeg });
    expect(pickerFn).toHaveBeenCalledWith({
      multiple: false,
      excludeAcceptAllOption: true,
      types: [
        {
          description: "Images (JPEG, PNG, WebP)",
          accept: {
            "image/jpeg": [".jpg", ".jpeg"],
            "image/png": [".png"],
            "image/webp": [".webp"],
          },
        },
      ],
    });

    if (picked.status !== "selected") throw new Error("Expected selected file");
    const normalized = await normalizeAvatarFile(picked.file, {
      attemptId: 4,
      pickerType: "file-system-access",
    });
    expect(normalized.width).toBe(1280);
    expect(normalized.height).toBe(960);
    expect(normalized.objectUrl).toBe("blob:mock-1");

    // Existing validation still rejects unsupported files even if returned by getFile().
    const spoofedGif = new File(
      [new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61])],
      "spoof.jpg",
      { type: "image/jpeg" },
    );
    await expect(
      normalizeAvatarFile(spoofedGif, { pickerType: "file-system-access" }),
    ).rejects.toThrow(/Unsupported file content/i);
  });
});
