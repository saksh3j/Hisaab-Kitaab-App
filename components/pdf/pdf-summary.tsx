import React from "react";
import { StyleSheet, Text, View } from "@react-pdf/renderer";
import {
  type LedgerSummary,
  formatIndianCurrency,
  formatSignedIndianCurrency,
  getPdfBalanceDirection,
} from "@/lib/ledger-statement";
import { PDF_COLORS, PdfText } from "./pdf-theme";

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  netCard: {
    flex: 1.45,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    justifyContent: "space-between",
  },
  sideCard: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    justifyContent: "space-between",
  },
  cardLabel: {
    fontSize: 7.5,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  netValue: {
    fontSize: 17,
    fontWeight: 700,
    marginTop: 4,
    marginBottom: 3,
  },
  sideValue: {
    fontSize: 13.5,
    fontWeight: 700,
    marginTop: 5,
    marginBottom: 2,
  },
  helperText: {
    fontSize: 7.5,
    color: PDF_COLORS.mutedText,
  },
});

export function PDFSummary({ summary }: { summary: LedgerSummary }) {
  const direction = getPdfBalanceDirection(summary.balance);

  const netTheme =
    direction.tone === "lena"
      ? {
          bg: PDF_COLORS.positiveGreenSoft,
          border: PDF_COLORS.positiveGreenBorder,
          labelColor: PDF_COLORS.positiveGreen,
          valueColor: PDF_COLORS.positiveGreen,
        }
      : direction.tone === "dena"
        ? {
            bg: PDF_COLORS.negativeCoralSoft,
            border: PDF_COLORS.negativeCoralBorder,
            labelColor: PDF_COLORS.negativeCoral,
            valueColor: PDF_COLORS.negativeCoral,
          }
        : {
            bg: PDF_COLORS.softLavender,
            border: PDF_COLORS.softLavenderBorder,
            labelColor: PDF_COLORS.primaryViolet,
            valueColor: PDF_COLORS.deepIndigo,
          };

  return (
    <View style={styles.row} wrap={false}>
      {/* Net Balance (Most Prominent) */}
      <View
        style={[
          styles.netCard,
          { backgroundColor: netTheme.bg, borderColor: netTheme.border },
        ]}
      >
        <Text style={[styles.cardLabel, { color: netTheme.labelColor }]}>
          {direction.label}
        </Text>
        <PdfText style={[styles.netValue, { color: netTheme.valueColor }]}>
          {formatSignedIndianCurrency(summary.balance)}
        </PdfText>
        <Text style={styles.helperText}>{direction.description}</Text>
      </View>

      {/* Total Lena */}
      <View
        style={[
          styles.sideCard,
          {
            backgroundColor: PDF_COLORS.positiveGreenSoft,
            borderColor: PDF_COLORS.positiveGreenBorder,
          },
        ]}
      >
        <Text style={[styles.cardLabel, { color: PDF_COLORS.positiveGreen }]}>
          Total Lena
        </Text>
        <PdfText style={[styles.sideValue, { color: PDF_COLORS.positiveGreen }]}>
          {`+ ${formatIndianCurrency(summary.totalLena)}`}
        </PdfText>
        <Text style={styles.helperText}>Receivable entries</Text>
      </View>

      {/* Total Dena */}
      <View
        style={[
          styles.sideCard,
          {
            backgroundColor: PDF_COLORS.negativeCoralSoft,
            borderColor: PDF_COLORS.negativeCoralBorder,
          },
        ]}
      >
        <Text style={[styles.cardLabel, { color: PDF_COLORS.negativeCoral }]}>
          Total Dena
        </Text>
        <PdfText style={[styles.sideValue, { color: PDF_COLORS.negativeCoral }]}>
          {`- ${formatIndianCurrency(summary.totalDena)}`}
        </PdfText>
        <Text style={styles.helperText}>Payable entries</Text>
      </View>
    </View>
  );
}
