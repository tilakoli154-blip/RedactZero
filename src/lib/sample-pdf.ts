import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

/**
 * Generates a realistic synthetic PDF in-browser (with fake PII)
 * so users can test auto-detection and permanent redaction in 1 click.
 */
export async function createSampleConfidentialPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("Confidential Client Onboarding & Bank Statement (Sample)");
  doc.setAuthor("Acme HR & Finance Dept");
  doc.setSubject("Contains synthetic PII for local redaction testing");

  const page = doc.addPage([595.28, 841.89]);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);

  const navy = rgb(0.06, 0.09, 0.16);
  const muted = rgb(0.35, 0.42, 0.5);

  page.drawText("CONFIDENTIAL — EMPLOYEE & BANKING SUMMARY (SAMPLE)", {
    x: 50,
    y: 780,
    size: 14,
    font: fontBold,
    color: navy,
  });

  page.drawText("Generated locally for testing RedactZero permanent redaction.", {
    x: 50,
    y: 760,
    size: 9,
    font: fontReg,
    color: muted,
  });

  const lines = [
    "Employee Name: Jordan Vance (Case Ref: PRJ-APOLLO-2026)",
    "Work Email: jordan.vance@northstar-holdings.co.uk",
    "Personal Email: j.vance.private@gmail.com",
    "Mobile Phone: +1 (415) 555-0198",
    "UK Direct Line: +44 20 7946 0958",
    "Date of Birth: 1989-07-14",
    "",
    "TAX & GOVERNMENT IDENTIFIERS",
    "US Social Security Number (SSN): 123-45-6789",
    "UK National Insurance Number: AB 12 34 56 C",
    "",
    "PAYROLL & CORPORATE CARD DETAILS",
    "IBAN Account: GB29 NWBK 6016 1331 9268 19",
    "Corporate Visa (Luhn Valid): 4532-0151-1283-0366",
    "VPN Static IPv4: 192.168.42.108",
    "",
    "NOTES FOR COMPLIANCE REVIEW:",
    "Please scrub all personal identifiers above before sharing this document",
    "with external auditors under GDPR Article 15 (DSAR) or HIPAA Safe Harbor.",
    "Try typing 'Jordan Vance' or 'PRJ-APOLLO-2026' in Custom Keywords!",
  ];

  let y = 715;
  for (const line of lines) {
    const isHeader =
      line === "TAX & GOVERNMENT IDENTIFIERS" ||
      line === "PAYROLL & CORPORATE CARD DETAILS" ||
      line === "NOTES FOR COMPLIANCE REVIEW:";
    page.drawText(line, {
      x: 50,
      y,
      size: isHeader ? 11 : 10.5,
      font: isHeader ? fontBold : fontReg,
      color: navy,
    });
    y -= line === "" ? 14 : 22;
  }

  return doc.save();
}
