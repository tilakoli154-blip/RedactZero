import type { PiiCategory } from "./pii";

export type RedactionSource = "auto" | "manual" | "ocr";

export interface RedactionBox {
  id: string;
  pageIndex: number; // 0-based
  /** Normalized coordinates in [0, 1] relative to page width/height */
  x: number;
  y: number;
  w: number;
  h: number;
  category: PiiCategory | "manual";
  label: string;
  source: RedactionSource;
  enabled: boolean;
  /** Masked preview snippet (never written to audit logs) */
  previewMask?: string;
}

export interface RenderedPage {
  pageIndex: number;
  width: number;
  height: number;
  dataUrl: string;
  extractedText: string;
  textRuns: TextRun[];
}

export interface TextRun {
  text: string;
  /** Normalized [0, 1] bounding box */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AuditCategoryCount {
  category: string;
  label: string;
  count: number;
}

export interface AuditSummary {
  certificateId: string;
  timestampUtc: string;
  fileName: string;
  fileType: "PDF" | "IMAGE" | "EMAIL/TEXT";
  pageCount: number;
  originalSizeBytes: number;
  redactedSizeBytes: number;
  originalSha256: string;
  redactedSha256: string;
  totalRedactions: number;
  categories: AuditCategoryCount[];
  verifiedZeroExtractableText: boolean;
  metadataStripped: boolean;
}
