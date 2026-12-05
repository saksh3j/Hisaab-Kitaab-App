import React from "react";
import { Document, Page } from "@react-pdf/renderer";
import type { LedgerStatementData } from "@/lib/ledger-statement";
import { basePdfStyles, ensurePdfFontsRegistered } from "./pdf-theme";
import { PDFHeader } from "./pdf-header";
import { PDFSummary } from "./pdf-summary";
import { PDFTransactionTable } from "./pdf-transaction-table";
import { PDFFooter } from "./pdf-footer";

export function LedgerPDFDocument({
  statement,
  fontBaseDir,
}: {
  statement: LedgerStatementData;
  fontBaseDir?: string;
}) {
  ensurePdfFontsRegistered(fontBaseDir);

  return (
    <Document
      title={`${statement.memberName} - Hisaab Kitaab Statement`}
      author={statement.senderName || "Hisaab Kitaab"}
      subject={
        statement.kind === "clearance"
          ? "Clearance Ledger Statement"
          : "Member Ledger Statement"
      }
      creator="Hisaab Kitaab"
    >
      <Page size="A4" style={basePdfStyles.page}>
        <PDFHeader statement={statement} />
        <PDFSummary summary={statement.summary} />
        <PDFTransactionTable statement={statement} />
        <PDFFooter generatedTimestamp={statement.generatedTimestamp} />
      </Page>
    </Document>
  );
}
