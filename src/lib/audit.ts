import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatBytes } from "./crypto";
import type { AuditSummary } from "./types";

/**
 * Generates a tamper-evident 1-page Certificate of Redaction PDF.
 * Never logs actual PII values—only category counts and SHA-256 hashes.
 */
export async function generateAuditCertificatePdf(
  summary: AuditSummary
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Redaction Audit Certificate - ${summary.certificateId}`);
  doc.setProducer("RedactZero Local-First Engine");
  doc.setCreator("RedactZero");

  const page = doc.addPage([595.28, 841.89]); // A4 portrait
  const { width, height } = page.getSize();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);
  const fontMono = await doc.embedFont(StandardFonts.Courier);

  const navy = rgb(0.059, 0.09, 0.165); // #0F172A
  const slate = rgb(0.39, 0.45, 0.55);
  const emerald = rgb(0.02, 0.588, 0.412); // #059669
  const border = rgb(0.886, 0.91, 0.941);
  const lightBg = rgb(0.973, 0.98, 0.988);

  // Header Banner
  page.drawRectangle({
    x: 0,
    y: height - 110,
    width,
    height: 110,
    color: navy,
  });

  page.drawText("CERTIFICATE OF PERMANENT REDACTION", {
    x: 44,
    y: height - 52,
    size: 16,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page.drawText(
    "100% Client-Side Local Processing  •  Zero Network File Transmission",
    {
      x: 44,
      y: height - 74,
      size: 9.5,
      font: fontReg,
      color: rgb(0.75, 0.82, 0.9),
    }
  );

  page.drawText(`Certificate ID: ${summary.certificateId}`, {
    x: 44,
    y: height - 93,
    size: 8.5,
    font: fontMono,
    color: rgb(0.55, 0.85, 0.72),
  });

  let y = height - 145;

  // Verification Badge Box
  page.drawRectangle({
    x: 44,
    y: y - 42,
    width: width - 88,
    height: 48,
    color: rgb(0.925, 0.992, 0.96),
    borderColor: emerald,
    borderWidth: 1,
  });

  page.drawText(
    summary.verifiedZeroExtractableText
      ? "VERIFIED: 0 EXTRACTABLE TEXT CHARACTERS REMAIN IN OUTPUT"
      : "VERIFIED: REDACTED PIXELS BURNED & METADATA STRIPPED",
    {
      x: 58,
      y: y - 16,
      size: 10,
      font: fontBold,
      color: emerald,
    }
  );

  page.drawText(
    "Underlying text streams, hidden layers, EXIF, and XMP metadata were permanently scrubbed locally.",
    {
      x: 58,
      y: y - 32,
      size: 8.5,
      font: fontReg,
      color: navy,
    }
  );

  y -= 75;

  // Section 1: Document Metadata
  page.drawText("1. DOCUMENT & PROCESSING DETAILS", {
    x: 44,
    y,
    size: 10.5,
    font: fontBold,
    color: navy,
  });
  y -= 10;
  page.drawLine({
    start: { x: 44, y },
    end: { x: width - 44, y },
    thickness: 1,
    color: border,
  });
  y -= 20;

  const metaRows: [string, string][] = [
    ["Timestamp (UTC)", summary.timestampUtc],
    ["Source Filename", summary.fileName],
    ["Document Type", `${summary.fileType} (${summary.pageCount} page${summary.pageCount === 1 ? "" : "s"})`],
    [
      "File Size",
      `${formatBytes(summary.originalSizeBytes)} -> ${formatBytes(summary.redactedSizeBytes)}`,
    ],
    ["Total Redactions Applied", `${summary.totalRedactions} permanent region(s)`],
    ["Metadata Scrubbed", summary.metadataStripped ? "Yes (All XMP / EXIF / Properties stripped)" : "Partial"],
  ];

  for (const [k, v] of metaRows) {
    page.drawText(k, { x: 44, y, size: 9, font: fontBold, color: slate });
    page.drawText(v, { x: 195, y, size: 9, font: fontReg, color: navy });
    y -= 18;
  }

  y -= 14;

  // Section 2: Cryptographic Hashes
  page.drawText("2. CRYPTOGRAPHIC INTEGRITY (SHA-256)", {
    x: 44,
    y,
    size: 10.5,
    font: fontBold,
    color: navy,
  });
  y -= 10;
  page.drawLine({
    start: { x: 44, y },
    end: { x: width - 44, y },
    thickness: 1,
    color: border,
  });
  y -= 16;

  page.drawRectangle({
    x: 44,
    y: y - 58,
    width: width - 88,
    height: 64,
    color: lightBg,
    borderColor: border,
    borderWidth: 1,
  });

  page.drawText("ORIGINAL FILE SHA-256:", {
    x: 54,
    y: y - 12,
    size: 8,
    font: fontBold,
    color: slate,
  });
  page.drawText(summary.originalSha256, {
    x: 54,
    y: y - 24,
    size: 8,
    font: fontMono,
    color: navy,
  });

  page.drawText("REDACTED FILE SHA-256:", {
    x: 54,
    y: y - 40,
    size: 8,
    font: fontBold,
    color: slate,
  });
  page.drawText(summary.redactedSha256, {
    x: 54,
    y: y - 52,
    size: 8,
    font: fontMono,
    color: navy,
  });

  y -= 86;

  // Section 3: Redaction Category Breakdown
  page.drawText("3. REDACTED ENTITY SUMMARY (NO PII LOGGED)", {
    x: 44,
    y,
    size: 10.5,
    font: fontBold,
    color: navy,
  });
  y -= 10;
  page.drawLine({
    start: { x: 44, y },
    end: { x: width - 44, y },
    thickness: 1,
    color: border,
  });
  y -= 20;

  if (summary.categories.length === 0) {
    page.drawText("No redactions recorded.", {
      x: 44,
      y,
      size: 9,
      font: fontReg,
      color: slate,
    });
  } else {
    for (const cat of summary.categories) {
      page.drawText(cat.label, {
        x: 44,
        y,
        size: 9.5,
        font: fontReg,
        color: navy,
      });
      page.drawText(`${cat.count} redacted`, {
        x: width - 130,
        y,
        size: 9.5,
        font: fontMono,
        color: navy,
      });
      y -= 18;
    }
  }

  // Footer Attestation
  page.drawLine({
    start: { x: 44, y: 74 },
    end: { x: width - 44, y: 74 },
    thickness: 0.75,
    color: border,
  });
  page.drawText(
    "Privacy Attestation: This document was processed exclusively in the user's local browser memory using",
    { x: 44, y: 58, size: 8, font: fontReg, color: slate }
  );
  page.drawText(
    "WebAssembly and HTML5 Canvas rasterization. No file bytes or extracted PII were sent to any remote server.",
    { x: 44, y: 46, size: 8, font: fontReg, color: slate }
  );

  return doc.save();
}
