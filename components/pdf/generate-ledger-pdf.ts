import React from "react";
import { pdf } from "@react-pdf/renderer";
import type { LedgerStatementData } from "@/lib/ledger-statement";
import { LedgerPDFDocument } from "./ledger-pdf-document";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Failed to encode PDF attachment."));
        return;
      }
      const commaIndex = result.indexOf(",");
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error("Failed to read PDF blob."));
    };
    reader.readAsDataURL(blob);
  });
}

export async function generateLedgerPdf(statement: LedgerStatementData): Promise<{
  blob: Blob;
  getBase64: () => Promise<string>;
  fileName: string;
  summary: LedgerStatementData["summary"];
}> {
  const element = React.createElement(LedgerPDFDocument, { statement });
  const blob = await pdf(element as React.ReactElement<any>).toBlob();

  return {
    blob,
    getBase64: () => blobToBase64(blob),
    fileName: statement.fileName,
    summary: statement.summary,
  };
}
