import React from "react";
import { StyleSheet, Text, View } from "@react-pdf/renderer";
import { PDF_COLORS } from "./pdf-theme";

const styles = StyleSheet.create({
  footer: {
    position: "absolute",
    bottom: 20,
    left: 32,
    right: 32,
    borderTopWidth: 1,
    borderTopColor: PDF_COLORS.border,
    paddingTop: 7,
  },
  noteText: {
    fontSize: 7,
    color: PDF_COLORS.mutedText,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brandText: {
    fontSize: 7.5,
    fontWeight: 700,
    color: PDF_COLORS.deepIndigo,
  },
  timestampText: {
    fontSize: 7.5,
    color: PDF_COLORS.mutedText,
  },
  pageText: {
    fontSize: 7.5,
    fontWeight: 600,
    color: PDF_COLORS.primaryViolet,
  },
});

export function PDFFooter({
  generatedTimestamp,
}: {
  generatedTimestamp: string;
}) {
  return (
    <View style={styles.footer} fixed>
      <Text style={styles.noteText}>
        This document reflects the transaction records saved in Hisaab Kitaab at
        the time of generation.
      </Text>
      <View style={styles.metaRow}>
        <Text style={styles.brandText}>Hisaab Kitaab</Text>
        <Text style={styles.timestampText}>
          Generated {generatedTimestamp}
        </Text>
        <Text
          style={styles.pageText}
          render={({ pageNumber, totalPages }) =>
            `Page ${pageNumber} of ${totalPages}`
          }
        />
      </View>
    </View>
  );
}
