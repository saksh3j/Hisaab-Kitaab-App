import React from "react";
import { StyleSheet, Text, View } from "@react-pdf/renderer";
import type { LedgerStatementData } from "@/lib/ledger-statement";
import { PDF_COLORS } from "./pdf-theme";

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 12,
  },
  banner: {
    backgroundColor: PDF_COLORS.deepIndigo,
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 10,
  },
  accentBar: {
    height: 4,
    backgroundColor: PDF_COLORS.primaryViolet,
    width: "100%",
  },
  bannerBody: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
  },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: PDF_COLORS.primaryViolet,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    color: PDF_COLORS.white,
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 1.5,
  },
  brandTitles: {
    flexDirection: "column",
  },
  brandName: {
    color: PDF_COLORS.white,
    fontSize: 15,
    fontWeight: 700,
    letterSpacing: 0.2,
  },
  docTitle: {
    color: "#C4BFF6",
    fontSize: 8,
    fontWeight: 600,
    letterSpacing: 1.4,
    marginTop: 2,
  },
  metaRight: {
    alignItems: "flex-end",
  },
  metaLabel: {
    color: "#B4B7D1",
    fontSize: 7.5,
    fontWeight: 500,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  metaValue: {
    color: PDF_COLORS.white,
    fontSize: 8.5,
    fontWeight: 600,
    marginTop: 2,
  },
  pageText: {
    color: "#9BE4EE",
    fontSize: 8,
    fontWeight: 600,
    marginTop: 4,
  },
  memberCard: {
    backgroundColor: PDF_COLORS.cardBg,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PDF_COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16,
  },
  memberLeft: {
    flex: 1.3,
    minWidth: 0,
  },
  memberRight: {
    flex: 1,
    alignItems: "flex-end",
  },
  sectionEyebrow: {
    fontSize: 7,
    fontWeight: 700,
    color: PDF_COLORS.primaryViolet,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 3,
  },
  memberName: {
    fontSize: 13,
    fontWeight: 700,
    color: PDF_COLORS.mainText,
    lineHeight: 1.3,
  },
  memberSub: {
    fontSize: 8.5,
    color: PDF_COLORS.mutedText,
    marginTop: 2.5,
  },
  badgesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  bookPill: {
    backgroundColor: PDF_COLORS.softLavender,
    borderWidth: 1,
    borderColor: PDF_COLORS.softLavenderBorder,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  bookPillText: {
    fontSize: 7.5,
    fontWeight: 600,
    color: PDF_COLORS.primaryViolet,
  },
  clearancePill: {
    backgroundColor: PDF_COLORS.cyanSoft,
    borderWidth: 1,
    borderColor: "#B7E7EE",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  clearancePillText: {
    fontSize: 7.5,
    fontWeight: 600,
    color: "#157E8E",
  },
  statRow: {
    alignItems: "flex-end",
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 7,
    fontWeight: 600,
    color: PDF_COLORS.mutedText,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  statValue: {
    fontSize: 8.5,
    fontWeight: 600,
    color: PDF_COLORS.mainText,
    marginTop: 1.5,
  },
});

export function PDFHeader({ statement }: { statement: LedgerStatementData }) {
  const isClearance = statement.kind === "clearance";

  return (
    <View style={styles.wrapper}>
      <View style={styles.banner}>
        <View style={styles.accentBar} />
        <View style={styles.bannerBody}>
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoText}>HK</Text>
            </View>
            <View style={styles.brandTitles}>
              <Text style={styles.brandName}>Hisaab Kitaab</Text>
              <Text style={styles.docTitle}>
                {isClearance
                  ? "CLEARANCE LEDGER STATEMENT"
                  : "MEMBER LEDGER STATEMENT"}
              </Text>
            </View>
          </View>

          <View style={styles.metaRight}>
            <Text style={styles.metaLabel}>Generated</Text>
            <Text style={styles.metaValue}>{statement.generatedTimestamp}</Text>
            <Text
              style={styles.pageText}
              render={({ pageNumber, totalPages }) =>
                `Page ${pageNumber} of ${totalPages}`
              }
            />
          </View>
        </View>
      </View>

      <View style={styles.memberCard} wrap={false}>
        <View style={styles.memberLeft}>
          <Text style={styles.sectionEyebrow}>Statement For</Text>
          <Text style={styles.memberName}>{statement.memberName}</Text>
          {statement.memberEmail ? (
            <Text style={styles.memberSub}>{statement.memberEmail}</Text>
          ) : null}
          {isClearance && statement.clearanceDate ? (
            <View style={styles.badgesRow}>
              <View style={styles.clearancePill}>
                <Text style={styles.clearancePillText}>
                  Cleared: {statement.clearanceDate}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.memberRight}>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Transactions</Text>
            <Text style={styles.statValue}>
              {statement.clearedCount > 0
                ? `${statement.totalTransactions} total (${statement.activeCount} active, ${statement.clearedCount} cleared)`
                : `${statement.totalTransactions} ${
                    statement.totalTransactions === 1 ? "entry" : "entries"
                  }`}
            </Text>
          </View>

          {statement.statementDateRange ? (
            <View style={[styles.statRow, { marginBottom: 0 }]}>
              <Text style={styles.statLabel}>Period</Text>
              <Text style={styles.statValue}>
                {statement.statementDateRange}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
