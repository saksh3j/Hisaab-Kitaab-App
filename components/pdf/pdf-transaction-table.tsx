import React from "react";
import { StyleSheet, Text, View } from "@react-pdf/renderer";
import {
  type LedgerStatementData,
  formatIndianCurrency,
  formatSignedIndianCurrency,
} from "@/lib/ledger-statement";
import { PDF_COLORS, PdfText } from "./pdf-theme";

const styles = StyleSheet.create({
  tableContainer: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PDF_COLORS.border,
    overflow: "hidden",
    backgroundColor: PDF_COLORS.cardBg,
  },
  headerRow: {
    flexDirection: "row",
    backgroundColor: PDF_COLORS.deepIndigo,
    paddingVertical: 8,
    paddingHorizontal: 10,
    alignItems: "center",
  },
  headerCell: {
    color: PDF_COLORS.white,
    fontSize: 7.5,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  row: {
    flexDirection: "row",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderTopWidth: 1,
    borderTopColor: PDF_COLORS.border,
    alignItems: "center",
  },
  rowEven: {
    backgroundColor: PDF_COLORS.cardBg,
  },
  rowOdd: {
    backgroundColor: PDF_COLORS.rowAltBg,
  },
  rowCleared: {
    backgroundColor: PDF_COLORS.clearedBg,
  },
  colDate: {
    width: "14%",
    paddingRight: 6,
  },
  colDesc: {
    width: "33%",
    paddingRight: 8,
  },
  colCategory: {
    width: "16%",
    paddingRight: 6,
    alignItems: "flex-start",
  },
  colAmount: {
    width: "18%",
    paddingRight: 6,
    alignItems: "flex-end",
  },
  colBalance: {
    width: "19%",
    alignItems: "flex-end",
  },
  dateText: {
    fontSize: 8,
    color: PDF_COLORS.mutedText,
    fontWeight: 500,
  },
  descText: {
    fontSize: 8.5,
    color: PDF_COLORS.mainText,
    lineHeight: 1.35,
  },
  clearedTag: {
    fontSize: 7,
    color: PDF_COLORS.positiveGreen,
    fontWeight: 600,
    marginTop: 2,
  },
  categoryPill: {
    backgroundColor: PDF_COLORS.softLavender,
    borderWidth: 1,
    borderColor: PDF_COLORS.softLavenderBorder,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
    maxWidth: "100%",
  },
  categoryText: {
    fontSize: 7,
    fontWeight: 600,
    color: PDF_COLORS.primaryViolet,
  },
  amountText: {
    fontSize: 8.5,
    fontWeight: 700,
    textAlign: "right",
  },
  balanceText: {
    fontSize: 8,
    fontWeight: 600,
    textAlign: "right",
  },
  totalsRow: {
    flexDirection: "row",
    backgroundColor: PDF_COLORS.softLavender,
    borderTopWidth: 1.5,
    borderTopColor: PDF_COLORS.softLavenderBorder,
    paddingVertical: 9,
    paddingHorizontal: 10,
    alignItems: "center",
  },
  totalsLabel: {
    fontSize: 8,
    fontWeight: 700,
    color: PDF_COLORS.deepIndigo,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  totalsCount: {
    fontSize: 7.5,
    color: PDF_COLORS.mutedText,
    fontWeight: 500,
  },
  totalsStack: {
    alignItems: "flex-end",
  },
  totalsSub: {
    fontSize: 7.5,
    fontWeight: 700,
    textAlign: "right",
  },
  emptyState: {
    paddingVertical: 26,
    paddingHorizontal: 16,
    alignItems: "center",
    backgroundColor: PDF_COLORS.cardBg,
  },
  emptyText: {
    fontSize: 9,
    color: PDF_COLORS.mutedText,
  },
});

export function PDFTransactionTable({
  statement,
}: {
  statement: LedgerStatementData;
}) {
  const { rows, summary, totalTransactions, activeCount, clearedCount } =
    statement;

  return (
    <View style={styles.tableContainer}>
      {/* Repeating Table Header */}
      <View style={styles.headerRow} fixed>
        <Text style={[styles.headerCell, styles.colDate]}>Date</Text>
        <Text style={[styles.headerCell, styles.colDesc]}>Description</Text>
        <Text style={[styles.headerCell, styles.colCategory]}>Category</Text>
        <Text
          style={[
            styles.headerCell,
            styles.colAmount,
            { textAlign: "right" },
          ]}
        >
          Amount
        </Text>
        <Text
          style={[
            styles.headerCell,
            styles.colBalance,
            { textAlign: "right" },
          ]}
        >
          Balance After
        </Text>
      </View>

      {rows.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No transactions recorded yet.</Text>
        </View>
      ) : (
        <>
          {rows.map((row, index) => {
            const isLena = row.type === "lena";
            const amountText = `${isLena ? "+" : "-"} ${formatIndianCurrency(
              row.amount,
            )}`;
            const amountColor = row.isCleared
              ? PDF_COLORS.mutedText
              : isLena
                ? PDF_COLORS.positiveGreen
                : PDF_COLORS.negativeCoral;

            const balanceAfterText = row.isCleared
              ? "Cleared"
              : row.balanceAfter === 0
                ? "Settled"
                : formatSignedIndianCurrency(row.balanceAfter);

            const balanceColor = row.isCleared
              ? PDF_COLORS.mutedText
              : row.balanceAfter > 0
                ? PDF_COLORS.positiveGreen
                : row.balanceAfter < 0
                  ? PDF_COLORS.negativeCoral
                  : PDF_COLORS.mainText;

            const rowBgStyle = row.isCleared
              ? styles.rowCleared
              : index % 2 === 0
                ? styles.rowEven
                : styles.rowOdd;

            return (
              <View key={row.id} style={[styles.row, rowBgStyle]} wrap={false}>
                <View style={styles.colDate}>
                  <Text style={styles.dateText}>{row.formattedDate}</Text>
                </View>

                <View style={styles.colDesc}>
                  <Text
                    style={[
                      styles.descText,
                      row.isCleared ? { color: PDF_COLORS.mutedText } : {},
                    ]}
                  >
                    {row.description}
                  </Text>
                  {row.isCleared ? (
                    <Text style={styles.clearedTag}>Cleared</Text>
                  ) : null}
                </View>

                <View style={styles.colCategory}>
                  <View style={styles.categoryPill}>
                    <Text style={styles.categoryText}>
                      {row.categoryLabel}
                    </Text>
                  </View>
                </View>

                <View style={styles.colAmount}>
                  <PdfText style={[styles.amountText, { color: amountColor }]}>
                    {amountText}
                  </PdfText>
                </View>

                <View style={styles.colBalance}>
                  <PdfText
                    style={[styles.balanceText, { color: balanceColor }]}
                  >
                    {balanceAfterText}
                  </PdfText>
                </View>
              </View>
            );
          })}

          {/* Totals Row */}
          <View style={styles.totalsRow} wrap={false}>
            <View style={styles.colDate}>
              <Text style={styles.totalsLabel}>Total</Text>
            </View>
            <View style={styles.colDesc}>
              <Text style={styles.totalsCount}>
                {clearedCount > 0
                  ? `${activeCount} active / ${clearedCount} cleared`
                  : `${totalTransactions} ${
                      totalTransactions === 1 ? "entry" : "entries"
                    }`}
              </Text>
            </View>
            <View style={styles.colCategory} />
            <View style={[styles.colAmount, styles.totalsStack]}>
              <PdfText
                style={[
                  styles.totalsSub,
                  { color: PDF_COLORS.positiveGreen },
                ]}
              >
                {`+ ${formatIndianCurrency(summary.totalLena)}`}
              </PdfText>
              <PdfText
                style={[
                  styles.totalsSub,
                  { color: PDF_COLORS.negativeCoral, marginTop: 1.5 },
                ]}
              >
                {`- ${formatIndianCurrency(summary.totalDena)}`}
              </PdfText>
            </View>
            <View style={styles.colBalance}>
              <PdfText
                style={[
                  styles.amountText,
                  {
                    color:
                      summary.balance > 0
                        ? PDF_COLORS.positiveGreen
                        : summary.balance < 0
                          ? PDF_COLORS.negativeCoral
                          : PDF_COLORS.deepIndigo,
                  },
                ]}
              >
                {formatSignedIndianCurrency(summary.balance)}
              </PdfText>
            </View>
          </View>
        </>
      )}
    </View>
  );
}
