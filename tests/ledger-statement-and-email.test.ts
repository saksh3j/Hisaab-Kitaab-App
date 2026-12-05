import React from "react";
import { describe, expect, it } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import {
  buildLedgerStatementData,
  buildLedgerStatementFilename,
  formatIndianCurrency,
  formatSignedIndianCurrency,
} from "../lib/ledger-statement";
import { buildLedgerEmailContent } from "../lib/ledger-email-templates";
import { LedgerPDFDocument } from "../components/pdf/ledger-pdf-document";
import { getAllCategories, type Member, type Transaction } from "../lib/store";

const DEFAULT_CATEGORIES = getAllCategories({});

function makeTransaction(
  index: number,
  overrides: Partial<Transaction> = {},
): Transaction {
  const day = String(((index - 1) % 28) + 1).padStart(2, "0");
  return {
    id: `txn-${index}`,
    type: index % 2 === 0 ? "dena" : "lena",
    amount: 250 * index,
    description: `Sample transaction #${index}`,
    date: `2026-11-${day}T10:30:00.000Z`,
    category: "food",
    ...overrides,
  };
}

function makeMember(
  transactions: Transaction[],
  overrides: Partial<Member> = {},
): Member {
  return {
    id: "member-1",
    name: "Rahul Sharma",
    email: "rahul.sharma@example.com",
    transactions,
    ...overrides,
  };
}

describe("Ledger Statement Data & Filenames", () => {
  it("sanitizes filenames for ledger and clearance statements", () => {
    const date = new Date(2026, 11, 5);
    expect(buildLedgerStatementFilename("Rahul Sharma", "ledger", date)).toBe(
      "Hisaab-Kitaab_Rahul-Sharma_Ledger_2026-12-05.pdf",
    );
    expect(
      buildLedgerStatementFilename("  Aarav / Mehta! ", "clearance", date),
    ).toBe("Hisaab-Kitaab_Aarav-Mehta_Clearance_2026-12-05.pdf");
    expect(buildLedgerStatementFilename("   ", "ledger", date)).toBe(
      "Hisaab-Kitaab_Member_Ledger_2026-12-05.pdf",
    );
  });

  it("formats Indian currency with ₹ and Indian grouping", () => {
    expect(formatIndianCurrency(123456.5)).toBe("₹1,23,456.5");
    expect(formatSignedIndianCurrency(1500)).toBe("+ ₹1,500");
    expect(formatSignedIndianCurrency(-2450)).toBe("- ₹2,450");
    expect(formatSignedIndianCurrency(0)).toBe("₹0");
  });

  it("preserves single-source-of-truth totals and running balances", () => {
    const member = makeMember([
      makeTransaction(1, { type: "lena", amount: 1200, date: "2026-11-01T10:00:00Z" }),
      makeTransaction(2, { type: "dena", amount: 450, date: "2026-11-02T10:00:00Z" }),
      makeTransaction(3, {
        type: "lena",
        amount: 300,
        date: "2026-11-03T10:00:00Z",
        clearedAt: "2026-11-04T10:00:00Z",
      }),
    ]);

    const statement = buildLedgerStatementData({
      member,
      categories: DEFAULT_CATEGORIES,
      senderName: "Saksham Jain",
      generatedAt: new Date(2026, 11, 5, 14, 0),
    });

    expect(statement.summary).toEqual({
      totalLena: 1200,
      totalDena: 450,
      balance: 750,
    });
    expect(statement.activeCount).toBe(2);
    expect(statement.clearedCount).toBe(1);
    expect(statement.totalTransactions).toBe(3);
    expect(statement.statementDateRange).toBe("01 Nov 2026 – 03 Nov 2026");
  });
});

describe("PDF Generation with @react-pdf/renderer", () => {
  const cases: Array<{ name: string; member: Member; kind?: "ledger" | "clearance" }> = [
    {
      name: "1. one transaction",
      member: makeMember([makeTransaction(1, { type: "lena", amount: 500 })]),
    },
    {
      name: "2. two transactions",
      member: makeMember([
        makeTransaction(1, { type: "lena", amount: 1500 }),
        makeTransaction(2, { type: "dena", amount: 400 }),
      ]),
    },
    {
      name: "3. ten transactions",
      member: makeMember(
        Array.from({ length: 10 }, (_, i) => makeTransaction(i + 1)),
      ),
    },
    {
      name: "4. long multi-page list (40 transactions)",
      member: makeMember(
        Array.from({ length: 40 }, (_, i) => makeTransaction(i + 1)),
      ),
    },
    {
      name: "5. long member name",
      member: makeMember([makeTransaction(1)], {
        name: "Shri Venkatasubramanian Narayanaswamy Iyer-Chattopadhyay",
      }),
    },
    {
      name: "6. long transaction description",
      member: makeMember([
        makeTransaction(1, {
          description:
            "Group dinner at Spice Route Restaurant including starters, main course, beverages, service charge, and cab fare back to hotel",
        }),
      ]),
    },
    {
      name: "7. negative balance",
      member: makeMember([makeTransaction(1, { type: "dena", amount: 2750 })]),
    },
    {
      name: "8. zero balance",
      member: makeMember([
        makeTransaction(1, { type: "lena", amount: 1000 }),
        makeTransaction(2, { type: "dena", amount: 1000 }),
      ]),
    },
    {
      name: "9. optional member email omitted",
      member: makeMember([makeTransaction(1)], { email: undefined }),
    },
    {
      name: "10. clearance snapshot",
      member: makeMember([
        makeTransaction(1, { type: "lena", amount: 1800 }),
        makeTransaction(2, { type: "dena", amount: 600 }),
      ]),
      kind: "clearance",
    },
  ];

  it.each(cases)("renders valid PDF buffer for: $name", async ({ member, kind }) => {
    const statement = buildLedgerStatementData({
      member,
      categories: DEFAULT_CATEGORIES,
      senderName: "Saksham Jain",
      kind: kind ?? "ledger",
      generatedAt: new Date(2026, 11, 5, 14, 15),
    });

    const buffer = await renderToBuffer(
      React.createElement(LedgerPDFDocument, { statement }) as React.ReactElement<any>,
    );

    expect(buffer.byteLength).toBeGreaterThan(1500);
    expect(buffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });
});

describe("Email Template Redesign", () => {
  it("renders normal ledger email with full-width Midnight Iris summary and escapes HTML", () => {
    const { subject, html } = buildLedgerEmailContent({
      kind: "ledger",
      memberName: 'Rahul <script>alert(1)</script>',
      senderName: "Saksham & Co",
      fileName: "Hisaab-Kitaab_Rahul_Ledger_2026-12-05.pdf",
      summary: { totalLena: 2500, totalDena: 750, balance: 1750 },
    });

    expect(subject).toBe(
      "Your Hisaab Kitaab Statement Is Ready – Rahul <script>alert(1)</script>",
    );
    expect(html).toContain("Your Hisaab is ready.");
    expect(html).toContain("Total Lena");
    expect(html).toContain("Total Dena");
    expect(html).toContain("Net Balance (Lena)");
    expect(html).toContain("₹1,750");
    expect(html).toContain("Complete member transaction statement");
    expect(html).toContain("Please keep this statement for your records.");
    expect(html).not.toContain('width="49%"');
    expect(html).not.toContain("Book:");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("Total Credit");
    expect(html).not.toContain("Total Debit");
    expect(html).not.toContain("Powered By");
  });

  it("renders clearance email accurately without claiming independent settlement", () => {
    const { subject, html } = buildLedgerEmailContent({
      kind: "clearance",
      memberName: "Aarav Mehta",
      senderName: "Saksham Jain",
      fileName: "Hisaab-Kitaab_Aarav-Mehta_Clearance_2026-12-05.pdf",
      summary: { totalLena: 1000, totalDena: 1500, balance: -500 },
      clearanceDate: "05 Dec 2026",
    });

    expect(subject).toBe("🎉 Your Hisaab Kitaab Ledger Has Been Cleared");
    expect(html).toContain("Your ledger has been cleared!");
    expect(html).toContain(
      "The attached statement captures the transaction records that were cleared from this ledger on",
    );
    expect(html).toContain("05 Dec 2026");
    expect(html).toContain("Net Balance at Clearance");
    expect(html).toContain("- ₹500");
    expect(html).not.toContain('width="49%"');
    expect(html).not.toContain("Book:");
    expect(html).not.toContain("Total Amount Settled");
    expect(html).not.toContain("FULLY SETTLED");
  });
});
