import { detectPiiInText, type PiiCategory } from "./pii";
import type { RedactionBox } from "./types";

export interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

export async function loadImageFromFile(file: File): Promise<LoadedImage> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });

  const dims = await new Promise<{ width: number; height: number }>(
    (resolve, reject) => {
      const img = new Image();
      img.onload = () =>
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error("Failed to decode image"));
      img.src = dataUrl;
    }
  );

  return { dataUrl, ...dims };
}

export async function runLocalOcrOnImage(
  imageDataUrl: string,
  width: number,
  height: number,
  enabledCategories: Set<PiiCategory>,
  customKeywords: string[],
  onProgress?: (pct: number) => void
): Promise<RedactionBox[]> {
  const Tesseract = await import("tesseract.js");
  const result = await Tesseract.recognize(imageDataUrl, "eng", {
    logger: (m) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        onProgress?.(Math.round(m.progress * 100));
      }
    },
  });

  // Extract words with bounding boxes from blocks/paragraphs/lines/words
  interface OcrWord {
    text: string;
    bbox: { x0: number; y0: number; x1: number; y1: number };
  }
  const words: OcrWord[] = [];
  const blocks = result.data.blocks ?? [];
  for (const block of blocks) {
    for (const para of block.paragraphs) {
      for (const line of para.lines) {
        for (const w of line.words) {
          if (w.text && w.text.trim()) {
            words.push({ text: w.text, bbox: w.bbox });
          }
        }
      }
    }
  }

  if (words.length === 0) return [];

  const spans: { word: OcrWord; start: number; end: number }[] = [];
  const parts: string[] = [];
  let cursor = 0;

  for (const w of words) {
    if (parts.length > 0) {
      parts.push(" ");
      cursor += 1;
    }
    const start = cursor;
    parts.push(w.text);
    cursor += w.text.length;
    spans.push({ word: w, start, end: cursor });
  }

  const joined = parts.join("");
  const matches = detectPiiInText(joined, enabledCategories, customKeywords);

  const boxes: RedactionBox[] = [];
  let seq = 0;

  for (const match of matches) {
    const overlapping = spans.filter(
      (s) => s.end > match.start && s.start < match.end
    );
    if (overlapping.length === 0) continue;

    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;

    for (const sp of overlapping) {
      minX = Math.min(minX, sp.word.bbox.x0);
      minY = Math.min(minY, sp.word.bbox.y0);
      maxX = Math.max(maxX, sp.word.bbox.x1);
      maxY = Math.max(maxY, sp.word.bbox.y1);
    }

    const padX = 0.005;
    const padY = 0.005;
    const x = Math.max(0, minX / width - padX);
    const y = Math.max(0, minY / height - padY);
    const w = Math.min(1 - x, (maxX - minX) / width + padX * 2);
    const h = Math.min(1 - y, (maxY - minY) / height + padY * 2);

    boxes.push({
      id: `ocr-${seq++}`,
      pageIndex: 0,
      x,
      y,
      w,
      h,
      category: match.category,
      label: match.label,
      source: "ocr",
      enabled: true,
      previewMask:
        match.value.length <= 4
          ? "••••"
          : `${match.value.slice(0, 2)}••••${match.value.slice(-2)}`,
    });
  }

  return boxes;
}

/**
 * Burns solid black pixels into the image and re-encodes via Canvas,
 * automatically stripping all EXIF, GPS, and camera metadata.
 */
export async function exportPermanentlyRedactedImage(
  imageDataUrl: string,
  width: number,
  height: number,
  boxes: RedactionBox[]
): Promise<Uint8Array> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Failed to load image for export"));
    el.src = imageDataUrl;
  });

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  ctx.drawImage(img, 0, 0, width, height);
  ctx.fillStyle = "#000000";

  for (const box of boxes.filter((b) => b.enabled)) {
    ctx.fillRect(
      Math.floor(box.x * width),
      Math.floor(box.y * height),
      Math.ceil(box.w * width),
      Math.ceil(box.h * height)
    );
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Image export failed"))),
      "image/png"
    );
  });

  return new Uint8Array(await blob.arrayBuffer());
}
