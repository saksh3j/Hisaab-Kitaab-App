import React from "react";
import { Font, StyleSheet, Text } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";

export const PDF_COLORS = {
  deepIndigo: "#292747",
  deepIndigoLight: "#36335D",
  primaryViolet: "#6958D6",
  softLavender: "#F0EDFC",
  softLavenderBorder: "#D8D1F7",
  cyan: "#20A9BD",
  cyanSoft: "#E9F7F9",
  positiveGreen: "#168B55",
  positiveGreenSoft: "#ECF8F2",
  positiveGreenBorder: "#BDE6D1",
  negativeCoral: "#D95768",
  negativeCoralSoft: "#FDF0F2",
  negativeCoralBorder: "#F5C6CD",
  pageBg: "#F7F8FC",
  cardBg: "#FFFFFF",
  rowAltBg: "#F4F5FB",
  clearedBg: "#EFFBF5",
  mainText: "#222638",
  mutedText: "#697086",
  border: "#E1E4F0",
  borderStrong: "#CBD0E3",
  white: "#FFFFFF",
} as const;

let fontsRegistered = false;

export function ensurePdfFontsRegistered(customBaseDir?: string): void {
  if (fontsRegistered) return;

  const baseDir =
    customBaseDir ??
    (typeof window !== "undefined"
      ? `${window.location.origin}/fonts`
      : `${process.cwd()}/public/fonts`);

  Font.register({
    family: "NotoSans",
    fonts: [
      {
        src: `${baseDir}/noto-sans-latin-400-normal.woff`,
        fontWeight: 400,
      },
      {
        src: `${baseDir}/noto-sans-latin-500-normal.woff`,
        fontWeight: 500,
      },
      {
        src: `${baseDir}/noto-sans-latin-600-normal.woff`,
        fontWeight: 600,
      },
      {
        src: `${baseDir}/noto-sans-latin-700-normal.woff`,
        fontWeight: 700,
      },
    ],
  });

  Font.register({
    family: "NotoSansCurrency",
    fonts: [
      {
        src: `${baseDir}/noto-sans-latin-ext-400-normal.woff`,
        fontWeight: 400,
      },
      {
        src: `${baseDir}/noto-sans-latin-ext-500-normal.woff`,
        fontWeight: 500,
      },
      {
        src: `${baseDir}/noto-sans-latin-ext-600-normal.woff`,
        fontWeight: 600,
      },
      {
        src: `${baseDir}/noto-sans-latin-ext-700-normal.woff`,
        fontWeight: 700,
      },
    ],
  });

  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

/**
 * Renders text while switching fontFamily to NotoSansCurrency for the ₹ glyph
 * so Indian Rupee amounts render crisply across all platforms.
 */
export function PdfText({
  children,
  style,
}: {
  children: string;
  style?: Style | Style[];
}) {
  if (!children.includes("₹")) {
    return React.createElement(Text, { style }, children);
  }

  const parts = children.split(/(₹)/g);
  return React.createElement(
    Text,
    { style },
    parts.map((part, idx) =>
      part === "₹"
        ? React.createElement(
            Text,
            { key: idx, style: { fontFamily: "NotoSansCurrency" } },
            "₹",
          )
        : part,
    ),
  );
}

export const basePdfStyles = StyleSheet.create({
  page: {
    fontFamily: "NotoSans",
    fontSize: 9,
    color: PDF_COLORS.mainText,
    backgroundColor: PDF_COLORS.pageBg,
    paddingTop: 28,
    paddingBottom: 64,
    paddingHorizontal: 32,
  },
});
