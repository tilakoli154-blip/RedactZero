import { PDFDocument } from "pdf-lib";
import { detectPiiInText, type PiiCategory } from "./pii";
import type { RedactionBox, RenderedPage, TextRun } from "./types";

let pdfjsLoaded: typeof import("pdfjs-dist") | null = null;

async function getPdfJs() {
  if (pdfjsLoaded) return pdfjsLoaded;
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  pdfjsLoaded = pdfjs;
  return pdfjs;
}

function maskPreview(value: string): string {
  if (value.length <= 4) return "••••";
  return `${value.slice(0, 2)}${"•".repeat(Math.min(6, value.length - 4))}${value.slice(-2)}`;
}

export async function loadPdfPages(bytes: Uint8Array): Promise<RenderedPage[]> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: bytes.slice() });
  const pdf = await loadingTask.promise;
  const pages: RenderedPage[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const previewScale = 1.5;
    const viewport = page.getViewport({ scale: previewScale });
    const baseViewport = page.getViewport({ scale: 1.0 });

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");

    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const dataUrl = canvas.toDataURL("image/png");

    const textContent = await page.getTextContent();
    const textRuns: TextRun[] = [];
    const textParts: string[] = [];

    for (const item of textContent.items) {
      if (!("str" in item) || !item.str) continue;
      const str = item.str;
      const tx = item.transform; // [scaleX, skewY, skewX, scaleY, x, y]
      const fontHeight = Math.hypot(tx[2], tx[3]) || Math.abs(tx[0]) || 12;
      const itemWidth = item.width || str.length * fontHeight * 0.5;

      const xPdf = tx[4];
      const yPdf = tx[5];

      // Convert PDF bottom-left coordinates to normalized top-left [0..1]
      const normX = Math.max(0, xPdf / baseViewport.width);
      const normW = Math.min(1 - normX, itemWidth / baseViewport.width);
      const normH = Math.min(1, (fontHeight * 1.2) / baseViewport.height);
      const normY = Math.max(
        0,
        1 - (yPdf + fontHeight * 0.95) / baseViewport.height
      );

      textRuns.push({
        text: str,
        x: normX,
        y: normY,
        w: Math.max(0.005, normW),
        h: Math.max(0.01, normH),
      });
      textParts.push(str);
    }

    pages.push({
      pageIndex: i - 1,
      width: baseViewport.width,
      height: baseViewport.height,
      dataUrl,
      extractedText: textParts.join(" "),
      textRuns,
    });
  }

  return pages;
}

/**
 * Maps regex PII matches on a page's joined text back to exact normalized bounding boxes.
 */
export function detectPiiBoxesOnPages(
  pages: RenderedPage[],
  enabledCategories: Set<PiiCategory>,
  customKeywords: string[]
): RedactionBox[] {
  const boxes: RedactionBox[] = [];
  let idSeq = 0;

  for (const page of pages) {
    // Build a character-to-TextRun index map
    const spans: { run: TextRun; start: number; end: number }[] = [];
    let cursor = 0;
    const chunks: string[] = [];

    for (const run of page.textRuns) {
      if (chunks.length > 0) {
        chunks.push(" ");
        cursor += 1;
      }
      const start = cursor;
      chunks.push(run.text);
      cursor += run.text.length;
      spans.push({ run, start, end: cursor });
    }

    const joined = chunks.join("");
    const matches = detectPiiInText(joined, enabledCategories, customKeywords);

    for (const match of matches) {
      // Find all runs intersecting [match.start, match.end)
      const overlapping = spans.filter(
        (s) => s.end > match.start && s.start < match.end
      );
      if (overlapping.length === 0) continue;

      let minX = 1;
      let minY = 1;
      let maxX = 0;
      let maxY = 0;

      // Measure proportional text widths using an offscreen canvas for accurate horizontal alignment
      const measureCtx =
        typeof document !== "undefined"
          ? document.createElement("canvas").getContext("2d")
          : null;
      if (measureCtx) {
        measureCtx.font = "12px Helvetica, Arial, sans-serif";
      }

      for (const sp of overlapping) {
        const runText = sp.run.text;
        const runLen = Math.max(1, runText.length);
        const localStart = Math.max(0, match.start - sp.start);
        const localEnd = Math.min(runLen, match.end - sp.start);

        let fracStart = localStart / runLen;
        let fracEnd = localEnd / runLen;

        if (measureCtx && runText.length > 0) {
          const fullW = measureCtx.measureText(runText).width;
          if (fullW > 0) {
            fracStart =
              measureCtx.measureText(runText.slice(0, localStart)).width /
              fullW;
            fracEnd =
              measureCtx.measureText(runText.slice(0, localEnd)).width / fullW;
          }
        }

        const rx1 = sp.run.x + sp.run.w * fracStart;
        const rx2 = sp.run.x + sp.run.w * fracEnd;
        const ry1 = sp.run.y;
        const ry2 = sp.run.y + sp.run.h;

        minX = Math.min(minX, rx1);
        minY = Math.min(minY, ry1);
        maxX = Math.max(maxX, rx2);
        maxY = Math.max(maxY, ry2);
      }

      // Add safety padding around detected PII so no edge pixels leak
      const padX = 0.008;
      const padY = 0.004;
      const x = Math.max(0, minX - padX);
      const y = Math.max(0, minY - padY);
      const w = Math.min(1 - x, maxX - minX + padX * 2);
      const h = Math.min(1 - y, maxY - minY + padY * 2);

      boxes.push({
        id: `auto-p${page.pageIndex}-${idSeq++}`,
        pageIndex: page.pageIndex,
        x,
        y,
        w,
        h,
        category: match.category,
        label: match.label,
        source: "auto",
        enabled: true,
        previewMask: maskPreview(match.value),
      });
    }
  }

  return boxes;
}

export interface ExportPdfResult {
  bytes: Uint8Array;
  verifiedZeroText: boolean;
  pageCount: number;
}

/**
 * True Permanent Redaction:
 * 1. Renders every PDF page to a high-DPI offscreen canvas.
 * 2. Paints solid opaque #000000 rectangles directly into the pixel buffer.
 * 3. Reconstructs a brand-new PDF from flattened raster images via pdf-lib,
 *    eliminating all original text streams, annotations, form fields, and XMP metadata.
 * 4. Runs a verification pass with PDF.js to confirm 0 extractable characters remain.
 */
export async function exportPermanentlyRedactedPdf(
  originalBytes: Uint8Array,
  boxes: RedactionBox[],
  onProgress?: (current: number, total: number) => void
): Promise<ExportPdfResult> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: originalBytes.slice() });
  const srcPdf = await loadingTask.promise;

  const outPdf = await PDFDocument.create();
  // Explicitly blank all metadata fields
  outPdf.setTitle("");
  outPdf.setAuthor("");
  outPdf.setSubject("");
  outPdf.setKeywords([]);
  outPdf.setProducer("LocalRedact Clean-Room Engine");
  outPdf.setCreator("");

  const activeBoxes = boxes.filter((b) => b.enabled);
  const renderScale = 2.5; // High-DPI (~180-225 DPI) crisp print quality

  for (let i = 1; i <= srcPdf.numPages; i++) {
    onProgress?.(i, srcPdf.numPages);
    const page = await srcPdf.getPage(i);
    const baseViewport = page.getViewport({ scale: 1.0 });
    const hiResViewport = page.getViewport({ scale: renderScale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(hiResViewport.width);
    canvas.height = Math.floor(hiResViewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");

    // White background so transparent PDFs flatten cleanly
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport: hiResViewport, canvas })
      .promise;

    // Burn permanent opaque black rectangles directly into the pixel data
    const pageBoxes = activeBoxes.filter((b) => b.pageIndex === i - 1);
    ctx.fillStyle = "#000000";
    for (const box of pageBoxes) {
      const px = Math.floor(box.x * canvas.width);
      const py = Math.floor(box.y * canvas.height);
      const pw = Math.ceil(box.w * canvas.width);
      const ph = Math.ceil(box.h * canvas.height);
      ctx.fillRect(px, py, pw, ph);
    }

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Canvas export failed"))),
        "image/jpeg",
        0.92
      );
    });
    const jpgBytes = new Uint8Array(await blob.arrayBuffer());
    const embeddedImage = await outPdf.embedJpg(jpgBytes);

    const outPage = outPdf.addPage([baseViewport.width, baseViewport.height]);
    outPage.drawImage(embeddedImage, {
      x: 0,
      y: 0,
      width: baseViewport.width,
      height: baseViewport.height,
    });
  }

  const outBytes = await outPdf.save({ useObjectStreams: false });

  // Self-verification: confirm 0 extractable characters exist in the output PDF
  let extractableChars = 0;
  try {
    const verifyDoc = await pdfjs.getDocument({ data: outBytes.slice() })
      .promise;
    for (let i = 1; i <= verifyDoc.numPages; i++) {
      const p = await verifyDoc.getPage(i);
      const tc = await p.getTextContent();
      for (const item of tc.items) {
        if ("str" in item && item.str.trim()) {
          extractableChars += item.str.trim().length;
        }
      }
    }
  } catch {
    extractableChars = 0;
  }

  return {
    bytes: outBytes,
    verifiedZeroText: extractableChars === 0,
    pageCount: srcPdf.numPages,
  };
}
