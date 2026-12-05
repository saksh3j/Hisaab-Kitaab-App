import {
  type LedgerSummary,
  formatIndianCurrency,
  formatSignedIndianCurrency,
} from "./ledger-statement";

export interface LedgerEmailTemplateParams {
  kind: "ledger" | "clearance";
  memberName: string;
  senderName: string;
  fileName: string;
  summary: LedgerSummary;
  clearanceDate?: string;
}

const FONT_STACK =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const COLORS = {
  outerBg: "#F7F8FC",
  cardBg: "#FFFFFF",
  deepIndigo: "#292747",
  primaryViolet: "#6958D6",
  softLavender: "#F0EDFC",
  softLavenderBorder: "#D8D1F7",
  cyan: "#20A9BD",
  cyanSoft: "#E9F7F9",
  cyanBorder: "#B7E7EE",
  green: "#168B55",
  greenSoft: "#ECF8F2",
  greenBorder: "#BDE6D1",
  coral: "#D95768",
  coralSoft: "#FDF0F2",
  coralBorder: "#F5C6CD",
  mainText: "#222638",
  mutedText: "#697086",
  border: "#E1E4F0",
};

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getEmailBalanceDirection(
  balance: number,
  safeMemberName: string,
  safeSenderName: string,
): {
  title: string;
  explanation: string;
  color: string;
  bg: string;
  border: string;
} {
  if (balance > 0) {
    return {
      title: "Net Balance (Lena)",
      explanation: `Amount due to ${safeSenderName} from ${safeMemberName}`,
      color: COLORS.green,
      bg: COLORS.greenSoft,
      border: COLORS.greenBorder,
    };
  }
  if (balance < 0) {
    return {
      title: "Net Balance (Dena)",
      explanation: `Amount ${safeSenderName} owes ${safeMemberName}`,
      color: COLORS.coral,
      bg: COLORS.coralSoft,
      border: COLORS.coralBorder,
    };
  }
  return {
    title: "Net Balance (Settled)",
    explanation: "No pending balance",
    color: COLORS.deepIndigo,
    bg: COLORS.softLavender,
    border: COLORS.softLavenderBorder,
  };
}

function renderSummarySection(params: {
  summary: LedgerSummary;
  netLabelOverride?: string;
  safeMemberName: string;
  safeSenderName: string;
}): string {
  const { summary, netLabelOverride, safeMemberName, safeSenderName } = params;
  const dir = getEmailBalanceDirection(
    summary.balance,
    safeMemberName,
    safeSenderName,
  );
  const netTitle = netLabelOverride ?? dir.title;

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;margin:0 0 20px 0;">
      <tr>
        <td style="padding:16px 18px;background-color:${dir.bg};border:1px solid ${dir.border};border-radius:12px;">
          <div style="font-family:${FONT_STACK};font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${dir.color};margin:0 0 6px 0;">
            ${netTitle}
          </div>
          <div style="font-family:${FONT_STACK};font-size:26px;font-weight:700;line-height:1.2;color:${dir.color};margin:0 0 4px 0;">
            ${escapeHtml(formatSignedIndianCurrency(summary.balance))}
          </div>
          <div style="font-family:${FONT_STACK};font-size:13px;line-height:1.4;color:${COLORS.mutedText};margin:0;">
            ${dir.explanation}
          </div>
        </td>
      </tr>
      <tr><td style="height:10px;font-size:0;line-height:0;">&nbsp;</td></tr>
      <tr>
        <td style="padding:16px 18px;background-color:${COLORS.greenSoft};border:1px solid ${COLORS.greenBorder};border-radius:12px;">
          <div style="font-family:${FONT_STACK};font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${COLORS.green};margin:0 0 6px 0;">
            Total Lena
          </div>
          <div style="font-family:${FONT_STACK};font-size:20px;font-weight:700;line-height:1.25;color:${COLORS.green};margin:0;">
            + ${escapeHtml(formatIndianCurrency(summary.totalLena))}
          </div>
        </td>
      </tr>
      <tr><td style="height:10px;font-size:0;line-height:0;">&nbsp;</td></tr>
      <tr>
        <td style="padding:16px 18px;background-color:${COLORS.coralSoft};border:1px solid ${COLORS.coralBorder};border-radius:12px;">
          <div style="font-family:${FONT_STACK};font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${COLORS.coral};margin:0 0 6px 0;">
            Total Dena
          </div>
          <div style="font-family:${FONT_STACK};font-size:20px;font-weight:700;line-height:1.25;color:${COLORS.coral};margin:0;">
            - ${escapeHtml(formatIndianCurrency(summary.totalDena))}
          </div>
        </td>
      </tr>
    </table>
  `;
}

function renderAttachmentPanel(safeFileName: string): string {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;margin:0 0 22px 0;background-color:${COLORS.softLavender};border:1px solid ${COLORS.softLavenderBorder};border-radius:12px;">
      <tr>
        <td style="padding:14px 16px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;">
            <tr>
              <td width="42" valign="middle" style="padding-right:12px;">
                <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                  <tr>
                    <td align="center" valign="middle" width="40" height="40" style="background-color:${COLORS.primaryViolet};border-radius:10px;font-family:${FONT_STACK};font-size:11px;font-weight:700;letter-spacing:0.06em;color:#FFFFFF;">
                      PDF
                    </td>
                  </tr>
                </table>
              </td>
              <td valign="middle">
                <div style="font-family:${FONT_STACK};font-size:13px;font-weight:700;color:${COLORS.mainText};word-break:break-word;margin:0 0 2px 0;">
                  ${safeFileName}
                </div>
                <div style="font-family:${FONT_STACK};font-size:12px;color:${COLORS.mutedText};margin:0;">
                  Complete member transaction statement
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;
}

function wrapEmailShell(params: {
  preheader: string;
  heading: string;
  badgeText?: string;
  bodyHtml: string;
  safeSenderName: string;
}): string {
  const { preheader, heading, badgeText, bodyHtml, safeSenderName } = params;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:0;background-color:${COLORS.outerBg};font-family:${FONT_STACK};color:${COLORS.mainText};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${preheader}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;background-color:${COLORS.outerBg};">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;max-width:600px;background-color:${COLORS.cardBg};border:1px solid ${COLORS.border};border-radius:16px;overflow:hidden;">
          <!-- Accent Bar -->
          <tr>
            <td style="height:4px;background-color:${COLORS.primaryViolet};font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Branded Header -->
          <tr>
            <td style="padding:24px 24px 22px 24px;background-color:${COLORS.deepIndigo};color:#FFFFFF;">
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;">
                <tr>
                  <td>
                    <span style="display:inline-block;font-family:${FONT_STACK};font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#C4BFF6;">
                      Hisaab Kitaab
                    </span>
                    ${
                      badgeText
                        ? `<span style="display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background-color:${COLORS.primaryViolet};font-family:${FONT_STACK};font-size:10px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#FFFFFF;">${badgeText}</span>`
                        : ""
                    }
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:10px;">
                    <h1 style="margin:0;font-family:${FONT_STACK};font-size:24px;font-weight:700;line-height:1.25;color:#FFFFFF;">
                      ${heading}
                    </h1>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:24px;">
              ${bodyHtml}

              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;border-top:1px solid ${COLORS.border};margin-top:8px;">
                <tr>
                  <td style="padding-top:16px;font-family:${FONT_STACK};font-size:13px;line-height:1.6;color:${COLORS.mutedText};">
                    Regards,<br />
                    <strong style="color:${COLORS.mainText};">${safeSenderName}</strong>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Minimal Branded Footer -->
          <tr>
            <td style="padding:14px 24px;background-color:${COLORS.outerBg};border-top:1px solid ${COLORS.border};font-family:${FONT_STACK};font-size:12px;line-height:1.5;color:${COLORS.mutedText};text-align:center;">
              Sent via <strong style="color:${COLORS.deepIndigo};">Hisaab Kitaab</strong>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildLedgerEmailContent(params: LedgerEmailTemplateParams): {
  subject: string;
  html: string;
} {
  const memberName = params.memberName.trim() || "Member";
  const senderName = params.senderName.trim() || "Hisaab Kitaab User";
  const fileName = params.fileName.trim() || `${memberName}_Ledger.pdf`;
  const clearanceDate = params.clearanceDate?.trim() || "";

  const safeMemberName = escapeHtml(memberName);
  const safeSenderName = escapeHtml(senderName);
  const safeFileName = escapeHtml(fileName);
  const safeClearanceDate = escapeHtml(clearanceDate);

  if (params.kind === "clearance") {
    const subject = "🎉 Your Hisaab Kitaab Ledger Has Been Cleared";

    const bodyHtml = `
      <p style="margin:0 0 14px 0;font-family:${FONT_STACK};font-size:15px;line-height:1.65;color:${COLORS.mainText};">
        Hi ${safeMemberName},
      </p>
      <p style="margin:0 0 18px 0;font-family:${FONT_STACK};font-size:15px;line-height:1.65;color:${COLORS.mutedText};">
        The attached statement captures the transaction records that were cleared from this ledger on <strong style="color:${COLORS.mainText};">${safeClearanceDate}</strong>.
      </p>

      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;margin:0 0 16px 0;background-color:${COLORS.cyanSoft};border:1px solid ${COLORS.cyanBorder};border-radius:12px;">
        <tr>
          <td style="padding:12px 16px;font-family:${FONT_STACK};font-size:13px;line-height:1.5;color:${COLORS.mainText};">
            <span style="font-weight:700;color:#157E8E;text-transform:uppercase;letter-spacing:0.06em;font-size:11px;">Ledger Cleared</span><br />
            Cleared on <strong>${safeClearanceDate}</strong>
          </td>
        </tr>
      </table>

      ${renderSummarySection({
        summary: params.summary,
        netLabelOverride: "Net Balance at Clearance",
        safeMemberName,
        safeSenderName,
      })}

      ${renderAttachmentPanel(safeFileName)}

      <p style="margin:0 0 14px 0;font-family:${FONT_STACK};font-size:14px;line-height:1.6;color:${COLORS.mutedText};">
        Please keep this statement for your records.
      </p>
    `;

    return {
      subject,
      html: wrapEmailShell({
        preheader: `Your Hisaab Kitaab ledger records were cleared on ${safeClearanceDate}.`,
        heading: "Your ledger has been cleared!",
        badgeText: "Clearance",
        bodyHtml,
        safeSenderName,
      }),
    };
  }

  // Normal ledger email
  const subject = `Your Hisaab Kitaab Statement Is Ready – ${memberName}`;

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-family:${FONT_STACK};font-size:15px;line-height:1.65;color:${COLORS.mainText};">
      Hi ${safeMemberName},
    </p>
    <p style="margin:0 0 20px 0;font-family:${FONT_STACK};font-size:15px;line-height:1.65;color:${COLORS.mutedText};">
      Your latest ledger statement is attached for your reference.
    </p>

    ${renderSummarySection({
      summary: params.summary,
      safeMemberName,
      safeSenderName,
    })}

    ${renderAttachmentPanel(safeFileName)}

    <p style="margin:0 0 14px 0;font-family:${FONT_STACK};font-size:14px;line-height:1.6;color:${COLORS.mutedText};">
      Please keep this statement for your records.
    </p>
  `;

  return {
    subject,
    html: wrapEmailShell({
      preheader: `Your Hisaab Kitaab ledger statement for ${safeMemberName} is attached.`,
      heading: "Your Hisaab is ready.",
      bodyHtml,
      safeSenderName,
    }),
  };
}
