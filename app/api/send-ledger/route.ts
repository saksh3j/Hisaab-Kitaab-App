import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { buildLedgerEmailContent } from "@/lib/ledger-email-templates";
import {
  type LedgerSummary,
  buildLedgerStatementFilename,
  formatStatementDate,
} from "@/lib/ledger-statement";

export const runtime = "nodejs";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SendLedgerPayload = {
  to?: string;
  memberName?: string;
  bookName?: string;
  fileName?: string;
  pdfBase64?: string;
  summary?: LedgerSummary;
  kind?: "ledger" | "clearance";
  senderName?: string;
  clearanceDate?: string;
};

export async function POST(request: Request) {
  const gmailUser = process.env.GMAIL_USER;
  const gmailPassword = process.env.GMAIL_APP_PASS;

  if (!gmailUser || !gmailPassword) {
    return NextResponse.json(
      { error: "GMAIL_USER or GMAIL_APP_PASS is missing in env." },
      { status: 500 },
    );
  }

  let body: SendLedgerPayload;
  try {
    body = (await request.json()) as SendLedgerPayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const to = body.to?.trim().toLowerCase();
  const memberName = body.memberName?.trim() || "Member";
  const kind = body.kind === "clearance" ? "clearance" : "ledger";
  const fileName =
    body.fileName?.trim() || buildLedgerStatementFilename(memberName, kind);
  const pdfBase64 = body.pdfBase64?.trim();
  const summary: LedgerSummary = {
    totalLena: body.summary?.totalLena ?? 0,
    totalDena: body.summary?.totalDena ?? 0,
    balance: body.summary?.balance ?? 0,
  };

  if (!to || !EMAIL_REGEX.test(to)) {
    return NextResponse.json(
      { error: "A valid recipient email is required." },
      { status: 400 },
    );
  }

  if (!pdfBase64) {
    return NextResponse.json(
      { error: "PDF attachment data is missing." },
      { status: 400 },
    );
  }

  const senderName = body.senderName?.trim() || "Hisaab Kitaab User";
  const clearanceDate =
    body.clearanceDate?.trim() || formatStatementDate(new Date());

  const { subject, html } = buildLedgerEmailContent({
    kind,
    memberName,
    senderName,
    fileName,
    summary,
    clearanceDate,
  });

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: gmailUser,
      pass: gmailPassword,
    },
  });

  try {
    const info = await transporter.sendMail({
      from: `Hisaab Kitaab <${gmailUser}>`,
      to,
      subject,
      html,
      attachments: [
        {
          filename: fileName,
          content: pdfBase64,
          encoding: "base64",
          contentType: "application/pdf",
        },
      ],
    });

    return NextResponse.json({
      ok: true,
      messageId: info.messageId,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to send email.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
