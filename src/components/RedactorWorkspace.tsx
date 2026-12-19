"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Crown,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  FileText,
  FolderArchive,
  Image as ImageIcon,
  Lock,
  Mail,
  Plus,
  RotateCcw,
  ScanText,
  Shield,
  ShieldCheck,
  Sparkles,
  Upload,
  WifiOff,
  X,
} from "lucide-react";
import {
  DEFAULT_ENABLED_CATEGORIES,
  PII_CATEGORIES,
  type PiiCategory,
} from "@/lib/pii";
import {
  detectPiiBoxesOnPages,
  exportPermanentlyRedactedPdf,
  loadPdfPages,
} from "@/lib/pdf-engine";
import {
  exportPermanentlyRedactedImage,
  loadImageFromFile,
  runLocalOcrOnImage,
} from "@/lib/image-engine";
import { parseEmailOrTextFile } from "@/lib/email-engine";
import { generateAuditCertificatePdf } from "@/lib/audit";
import { formatBytes, sha256Hex } from "@/lib/crypto";
import { createSampleConfidentialPdf } from "@/lib/sample-pdf";
import {
  DEFAULT_FREE_LICENSE,
  FREE_MAX_PAGES,
  loadSavedPresets,
  loadStoredLicense,
  savePresets,
  saveStoredLicense,
  type KeywordPreset,
  type LicenseState,
} from "@/lib/license";
import { SEO_LANDING_PAGES } from "@/lib/seo-pages";
import type { AuditSummary, RedactionBox, RenderedPage } from "@/lib/types";
import { DocumentCanvas } from "./DocumentCanvas";
import { TextEmailWorkspace } from "./TextEmailWorkspace";
import { BulkBatchWorkspace } from "./BulkBatchWorkspace";
import { UpgradeModal } from "./UpgradeModal";

type WorkspaceMode = "empty" | "pdf" | "image" | "text" | "batch";

export interface RedactorWorkspaceProps {
  initialCategories?: PiiCategory[];
  badgeText?: string;
  headline?: string;
  subheadline?: string;
  suggestedKeywords?: string[];
  extraBelowFold?: React.ReactNode;
}

export function RedactorWorkspace({
  initialCategories,
  badgeText = "GDPR & HIPAA Safe by Design — Zero Cloud Uploads",
  headline = "Permanently redact PDFs, images, and emails—without uploading a single byte.",
  subheadline = "Auto-detect emails, SSNs, IBANs, and card numbers in seconds. We burn blackouts into pixels, strip hidden text layers & metadata, and generate a SHA-256 Audit Certificate locally.",
  suggestedKeywords,
  extraBelowFold,
}: RedactorWorkspaceProps) {
  const [mode, setMode] = useState<WorkspaceMode>("empty");
  const [fileName, setFileName] = useState("");
  const [originalBytes, setOriginalBytes] = useState<Uint8Array | null>(null);

  // License & Presets state
  const [license, setLicense] = useState<LicenseState>(DEFAULT_FREE_LICENSE);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<string | undefined>(
    undefined
  );
  const [savedPresets, setSavedPresets] = useState<KeywordPreset[]>([]);

  useEffect(() => {
    setLicense(loadStoredLicense());
    setSavedPresets(loadSavedPresets());
  }, []);

  // PDF state
  const [pdfPages, setPdfPages] = useState<RenderedPage[]>([]);

  // Image state
  const [imageData, setImageData] = useState<{
    dataUrl: string;
    width: number;
    height: number;
  } | null>(null);

  // Email/Text state
  const [initialText, setInitialText] = useState("");

  // Redaction controls
  const [enabledCategories, setEnabledCategories] = useState<Set<PiiCategory>>(
    () =>
      initialCategories
        ? new Set(initialCategories)
        : new Set(DEFAULT_ENABLED_CATEGORIES)
  );
  const [customKeywords, setCustomKeywords] = useState<string[]>(
    () => suggestedKeywords ?? []
  );
  const [keywordInput, setKeywordInput] = useState("");
  const [autoBoxes, setAutoBoxes] = useState<RedactionBox[]>([]);
  const [manualBoxes, setManualBoxes] = useState<RedactionBox[]>([]);
  const [ocrBoxes, setOcrBoxes] = useState<RedactionBox[]>([]);
  const [previewBlackout, setPreviewBlackout] = useState(false);

  // Status & export state
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState("");
  const [ocrProgress, setOcrProgress] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Completed redaction output
  const [redactedOutput, setRedactedOutput] = useState<{
    bytes: Uint8Array;
    downloadName: string;
    mimeType: string;
    audit: AuditSummary;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const requirePro = (reason: string): boolean => {
    if (license.isPro) return true;
    setUpgradeReason(reason);
    setUpgradeOpen(true);
    return false;
  };

  // Re-run automatic PII detection on PDF whenever toggles or keywords change
  useEffect(() => {
    if (mode !== "pdf" || pdfPages.length === 0) return;
    const detected = detectPiiBoxesOnPages(
      pdfPages,
      enabledCategories,
      customKeywords
    );
    setAutoBoxes(detected);
  }, [mode, pdfPages, enabledCategories, customKeywords]);

  const allBoxes = useMemo(
    () => [...autoBoxes, ...ocrBoxes, ...manualBoxes],
    [autoBoxes, ocrBoxes, manualBoxes]
  );

  const activeBoxCount = useMemo(
    () => allBoxes.filter((b) => b.enabled).length,
    [allBoxes]
  );

  const exceedsFreePageLimit =
    !license.isPro && mode === "pdf" && pdfPages.length > FREE_MAX_PAGES;

  const resetWorkspace = () => {
    setMode("empty");
    setFileName("");
    setOriginalBytes(null);
    setPdfPages([]);
    setImageData(null);
    setInitialText("");
    setAutoBoxes([]);
    setManualBoxes([]);
    setOcrBoxes([]);
    setRedactedOutput(null);
    setErrorMsg(null);
    setOcrProgress(null);
    setPreviewBlackout(false);
  };

  const handlePdfBytes = useCallback(async (bytes: Uint8Array, name: string) => {
    setErrorMsg(null);
    setIsLoading(true);
    setLoadingMsg("Rendering PDF pages locally in browser...");
    setRedactedOutput(null);
    setManualBoxes([]);
    setOcrBoxes([]);

    try {
      const pages = await loadPdfPages(bytes);
      setOriginalBytes(bytes);
      setFileName(name);
      setPdfPages(pages);
      setMode("pdf");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Could not open PDF: ${err.message}`
          : "Could not open PDF file."
      );
    } finally {
      setIsLoading(false);
      setLoadingMsg("");
    }
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      setRedactedOutput(null);
      const lower = file.name.toLowerCase();

      if (lower.endsWith(".pdf") || file.type === "application/pdf") {
        const bytes = new Uint8Array(await file.arrayBuffer());
        await handlePdfBytes(bytes, file.name);
        return;
      }

      if (
        file.type.startsWith("image/") ||
        /\.(png|jpe?g|webp)$/i.test(lower)
      ) {
        setIsLoading(true);
        setLoadingMsg("Loading image locally...");
        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          const loaded = await loadImageFromFile(file);
          setOriginalBytes(bytes);
          setFileName(file.name);
          setImageData(loaded);
          setAutoBoxes([]);
          setManualBoxes([]);
          setOcrBoxes([]);
          setMode("image");
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to load image."
          );
        } finally {
          setIsLoading(false);
          setLoadingMsg("");
        }
        return;
      }

      if (
        lower.endsWith(".eml") ||
        lower.endsWith(".txt") ||
        file.type.startsWith("text/")
      ) {
        setIsLoading(true);
        setLoadingMsg("Parsing email / text locally...");
        try {
          const parsed = await parseEmailOrTextFile(file);
          setFileName(file.name);
          setInitialText(parsed.rawText);
          setMode("text");
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to parse file."
          );
        } finally {
          setIsLoading(false);
          setLoadingMsg("");
        }
        return;
      }

      setErrorMsg(
        "Unsupported file type. Drop a PDF, PNG/JPG image, .EML email, or .TXT file."
      );
    },
    [handlePdfBytes]
  );

  const handleLoadSamplePdf = async () => {
    setIsLoading(true);
    setLoadingMsg("Generating synthetic confidential PDF locally...");
    try {
      const bytes = await createSampleConfidentialPdf();
      await handlePdfBytes(bytes, "sample-confidential-onboarding.pdf");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to create sample PDF."
      );
      setIsLoading(false);
    }
  };

  const toggleCategory = (cat: PiiCategory) => {
    setEnabledCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const addCustomKeyword = () => {
    const trimmed = keywordInput.trim();
    if (!trimmed) return;
    const parts = trimmed
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    if (parts.length === 0) return;
    setCustomKeywords((prev) => Array.from(new Set([...prev, ...parts])));
    setKeywordInput("");
  };

  const removeCustomKeyword = (kw: string) => {
    setCustomKeywords((prev) => prev.filter((k) => k !== kw));
  };

  const handleSaveCurrentPreset = () => {
    if (
      !requirePro(
        "Saving reusable Custom Keyword Presets is a Pro feature. Activate a key (or use REDACT-DEMO-PRO) to unlock."
      )
    ) {
      return;
    }
    if (customKeywords.length === 0) return;
    const name = window.prompt(
      "Name this keyword preset (e.g., GDPR DSAR Pack):",
      `Preset ${savedPresets.length + 1}`
    );
    if (!name || !name.trim()) return;
    const next: KeywordPreset[] = [
      ...savedPresets,
      {
        id: `preset-${Date.now()}`,
        name: name.trim(),
        keywords: [...customKeywords],
      },
    ];
    setSavedPresets(next);
    savePresets(next);
  };

  const handleApplyPreset = (preset: KeywordPreset) => {
    setCustomKeywords((prev) =>
      Array.from(new Set([...prev, ...preset.keywords]))
    );
  };

  const handleToggleBox = (id: string) => {
    const toggle = (list: RedactionBox[]) =>
      list.map((b) => (b.id === id ? { ...b, enabled: !b.enabled } : b));
    setAutoBoxes(toggle);
    setOcrBoxes(toggle);
    setManualBoxes(toggle);
  };

  const handleDeleteBox = (id: string) => {
    setManualBoxes((prev) => prev.filter((b) => b.id !== id));
    setOcrBoxes((prev) => prev.filter((b) => b.id !== id));
  };

  const handleAddManualBox = (box: Omit<RedactionBox, "id">) => {
    setManualBoxes((prev) => [
      ...prev,
      { ...box, id: `manual-${Date.now()}-${prev.length}` },
    ]);
  };

  const handleRunOcr = async () => {
    if (
      !requirePro(
        "In-browser Local OCR for scanned PDFs and images is a Pro feature. Try demo key REDACT-DEMO-PRO to test it now."
      )
    ) {
      return;
    }
    setErrorMsg(null);
    setOcrProgress(1);
    try {
      if (mode === "image" && imageData) {
        const boxes = await runLocalOcrOnImage(
          imageData.dataUrl,
          imageData.width,
          imageData.height,
          enabledCategories,
          customKeywords,
          (pct) => setOcrProgress(pct)
        );
        setOcrBoxes(boxes);
      } else if (mode === "pdf" && pdfPages.length > 0) {
        const collected: RedactionBox[] = [];
        for (let i = 0; i < pdfPages.length; i++) {
          const p = pdfPages[i];
          const pageBoxes = await runLocalOcrOnImage(
            p.dataUrl,
            Math.floor(p.width * 1.5),
            Math.floor(p.height * 1.5),
            enabledCategories,
            customKeywords,
            (pct) =>
              setOcrProgress(
                Math.round(((i + pct / 100) / pdfPages.length) * 100)
              )
          );
          collected.push(
            ...pageBoxes.map((b, idx) => ({
              ...b,
              id: `ocr-p${p.pageIndex}-${idx}`,
              pageIndex: p.pageIndex,
            }))
          );
        }
        setOcrBoxes(collected);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Local OCR failed: ${err.message}`
          : "Local OCR failed."
      );
    } finally {
      setOcrProgress(null);
    }
  };

  const triggerDownload = (bytes: Uint8Array, name: string, mime: string) => {
    const blob = new Blob([new Uint8Array(bytes)], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePermanentRedact = async () => {
    if (!originalBytes) return;
    if (exceedsFreePageLimit) {
      requirePro(
        `Your PDF has ${pdfPages.length} pages. Free tier supports up to ${FREE_MAX_PAGES} pages per PDF—upgrade to Pro (or use REDACT-DEMO-PRO) for unlimited pages.`
      );
      return;
    }

    setErrorMsg(null);
    setIsExporting(true);
    setExportProgress("Rasterizing pages & burning permanent redactions...");

    try {
      const enabled = allBoxes.filter((b) => b.enabled);
      const counts = new Map<string, { label: string; count: number }>();
      for (const b of enabled) {
        const cur = counts.get(b.category);
        if (cur) cur.count += 1;
        else counts.set(b.category, { label: b.label, count: 1 });
      }

      const originalSha256 = await sha256Hex(originalBytes);

      if (mode === "pdf") {
        const result = await exportPermanentlyRedactedPdf(
          originalBytes,
          allBoxes,
          (cur, total) =>
            setExportProgress(
              `Burning permanent pixels & stripping metadata (Page ${cur}/${total})...`
            )
        );
        const redactedSha256 = await sha256Hex(result.bytes);
        const downloadName =
          fileName.replace(/\.pdf$/i, "") + "-redacted.pdf";

        const audit: AuditSummary = {
          certificateId: `RZ-${Date.now().toString(36).toUpperCase()}`,
          timestampUtc: new Date().toISOString(),
          fileName,
          fileType: "PDF",
          pageCount: result.pageCount,
          originalSizeBytes: originalBytes.byteLength,
          redactedSizeBytes: result.bytes.byteLength,
          originalSha256,
          redactedSha256,
          totalRedactions: enabled.length,
          categories: Array.from(counts.entries()).map(([category, v]) => ({
            category,
            label: v.label,
            count: v.count,
          })),
          verifiedZeroExtractableText: result.verifiedZeroText,
          metadataStripped: true,
        };

        setRedactedOutput({
          bytes: result.bytes,
          downloadName,
          mimeType: "application/pdf",
          audit,
        });
        triggerDownload(result.bytes, downloadName, "application/pdf");
      } else if (mode === "image" && imageData) {
        setExportProgress("Burning pixels & stripping EXIF metadata...");
        const outBytes = await exportPermanentlyRedactedImage(
          imageData.dataUrl,
          imageData.width,
          imageData.height,
          allBoxes
        );
        const redactedSha256 = await sha256Hex(outBytes);
        const downloadName =
          fileName.replace(/\.(png|jpe?g|webp)$/i, "") + "-redacted.png";

        const audit: AuditSummary = {
          certificateId: `RZ-${Date.now().toString(36).toUpperCase()}`,
          timestampUtc: new Date().toISOString(),
          fileName,
          fileType: "IMAGE",
          pageCount: 1,
          originalSizeBytes: originalBytes.byteLength,
          redactedSizeBytes: outBytes.byteLength,
          originalSha256,
          redactedSha256,
          totalRedactions: enabled.length,
          categories: Array.from(counts.entries()).map(([category, v]) => ({
            category,
            label: v.label,
            count: v.count,
          })),
          verifiedZeroExtractableText: true,
          metadataStripped: true,
        };

        setRedactedOutput({
          bytes: outBytes,
          downloadName,
          mimeType: "image/png",
          audit,
        });
        triggerDownload(outBytes, downloadName, "image/png");
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Permanent redaction failed."
      );
    } finally {
      setIsExporting(false);
      setExportProgress("");
    }
  };

  const handleDownloadAuditPdf = async () => {
    if (!redactedOutput) return;
    if (
      !requirePro(
        "Downloadable SHA-256 Redaction Audit Certificates are a Pro feature. Activate a key (or use REDACT-DEMO-PRO) to download."
      )
    ) {
      return;
    }
    const pdfBytes = await generateAuditCertificatePdf(redactedOutput.audit);
    triggerDownload(
      pdfBytes,
      `${redactedOutput.audit.certificateId}-audit-certificate.pdf`,
      "application/pdf"
    );
  };

  const handleDeactivateLicense = () => {
    saveStoredLicense(DEFAULT_FREE_LICENSE);
    setLicense(DEFAULT_FREE_LICENSE);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <UpgradeModal
        open={upgradeOpen}
        reason={upgradeReason}
        onClose={() => setUpgradeOpen(false)}
        onActivated={(next) => setLicense(next)}
      />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0F172A] flex items-center justify-center text-white">
              <Shield className="w-4.5 h-4.5" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-[#0F172A]">
                RedactZero
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                LOCAL-FIRST
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <div
              title="All PDF rendering, PII scanning, OCR, and pixel burn-in happen strictly in your browser memory."
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono font-medium"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              0 KB Uploaded • Local Only
            </div>

            {license.isPro ? (
              <button
                type="button"
                onClick={handleDeactivateLicense}
                title="Click to switch back to Free tier"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0F172A] text-emerald-400 text-xs font-mono font-semibold cursor-pointer hover:bg-slate-800"
              >
                <Crown className="w-3.5 h-3.5" />
                {license.planName}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setUpgradeReason(undefined);
                  setUpgradeOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                Upgrade Pro
              </button>
            )}

            {mode !== "empty" && (
              <button
                type="button"
                onClick={resetWorkspace}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                New
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
            <div className="flex-1">{errorMsg}</div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-red-500 hover:text-red-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* EMPTY STATE / HERO + DROPZONE */}
        {mode === "empty" && (
          <div className="max-w-4xl mx-auto">
            <div className="text-center space-y-4 mb-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-medium">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                {badgeText}
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0F172A] leading-tight">
                {headline}
              </h1>
              <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
                {subheadline}
              </p>
            </div>

            {/* Drag & Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const files = e.dataTransfer.files;
                if (files && files.length > 1) {
                  if (
                    requirePro(
                      "Bulk multi-file ZIP batch redaction is a Pro feature. Use demo key REDACT-DEMO-PRO to unlock."
                    )
                  ) {
                    setMode("batch");
                  }
                  return;
                }
                const f = files?.[0];
                if (f) handleFile(f);
              }}
              className={`rounded-2xl border-2 border-dashed p-10 text-center transition-all bg-white shadow-sm ${
                isDragging
                  ? "border-[#0F172A] bg-slate-50 scale-[1.01]"
                  : "border-slate-300 hover:border-slate-400"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.eml,.txt"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
                className="hidden"
              />

              {isLoading ? (
                <div className="py-6 space-y-3">
                  <div className="w-10 h-10 border-4 border-slate-200 border-t-[#0F172A] rounded-full animate-spin mx-auto" />
                  <p className="text-sm font-medium text-slate-700">
                    {loadingMsg}
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-[#0F172A]">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-[#0F172A]">
                      Drop a PDF, image, or email (.eml) here
                    </p>
                    <p className="text-sm text-slate-500 mt-1">
                      Files stay strictly on your device • Free up to{" "}
                      {FREE_MAX_PAGES} pages (no watermark)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 shadow-sm cursor-pointer"
                    >
                      <FileText className="w-4 h-4" />
                      Select File
                    </button>

                    <button
                      type="button"
                      onClick={handleLoadSamplePdf}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      Try Sample PDF
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFileName("pasted-email.txt");
                        setInitialText("");
                        setMode("text");
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                    >
                      <Mail className="w-4 h-4 text-slate-600" />
                      Paste Email / Text
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (
                          requirePro(
                            "Bulk multi-file ZIP batch redaction is a Pro feature. Enter demo key REDACT-DEMO-PRO to unlock."
                          )
                        ) {
                          setMode("batch");
                        }
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50/70 text-slate-900 text-sm font-semibold hover:bg-amber-100/70 cursor-pointer"
                    >
                      <FolderArchive className="w-4 h-4 text-amber-700" />
                      Bulk ZIP Batch
                      {!license.isPro && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-amber-300">
                          PRO
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 3 Trust Proof Points */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
                  <WifiOff className="w-4.5 h-4.5" />
                </div>
                <h3 className="font-semibold text-sm text-[#0F172A]">
                  Works in Airplane Mode
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Disconnect your Wi-Fi right now—the redactor still works 100%.
                  Prove to yourself zero bytes ever leave your machine.
                </p>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <div className="w-9 h-9 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center mb-3">
                  <ShieldCheck className="w-4.5 h-4.5" />
                </div>
                <h3 className="font-semibold text-sm text-[#0F172A]">
                  True Pixel-Level Destruction
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  We rasterize pages, burn opaque pixels, and rebuild a clean
                  PDF with zero hidden text layer or XMP/EXIF metadata.
                </p>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <div className="w-9 h-9 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center mb-3">
                  <FileCheck2 className="w-4.5 h-4.5" />
                </div>
                <h3 className="font-semibold text-sm text-[#0F172A]">
                  SHA-256 Audit Certificate
                </h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Download a 1-page compliance summary with cryptographic hashes
                  and redacted category counts—never logging raw PII.
                </p>
              </div>
            </div>

            {extraBelowFold}
          </div>
        )}

        {/* ACTIVE WORKSPACE (PDF / IMAGE / EMAIL / BATCH) */}
        {mode !== "empty" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar: PII Detection Controls */}
            <aside className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-22">
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Auto-Detect PII
                  </h2>
                  <span className="text-xs font-mono text-slate-600">
                    {mode === "text" || mode === "batch"
                      ? "Active"
                      : `${activeBoxCount} active`}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {PII_CATEGORIES.filter((c) => c.id !== "custom").map(
                    (cat) => {
                      const checked = enabledCategories.has(cat.id);
                      const count = allBoxes.filter(
                        (b) => b.category === cat.id && b.enabled
                      ).length;
                      return (
                        <label
                          key={cat.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200 transition"
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCategory(cat.id)}
                              className="rounded border-slate-300 text-[#0F172A] focus:ring-[#0F172A]"
                            />
                            <span className="text-xs font-medium text-slate-800">
                              {cat.label}
                            </span>
                          </div>
                          {mode !== "text" && mode !== "batch" && count > 0 && (
                            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-red-50 text-red-700 font-semibold">
                              {count}
                            </span>
                          )}
                        </label>
                      );
                    }
                  )}
                </div>

                {/* Custom Keywords + Saved Presets */}
                <div className="pt-3 border-t border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                      Custom Keywords
                    </label>
                    {customKeywords.length > 0 && (
                      <button
                        type="button"
                        onClick={handleSaveCurrentPreset}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
                      >
                        <Bookmark className="w-3 h-3" />
                        Save Preset
                      </button>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addCustomKeyword();
                        }
                      }}
                      placeholder="e.g. Jordan Vance, Case ID"
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-[#0F172A]"
                    />
                    <button
                      type="button"
                      onClick={addCustomKeyword}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
                      aria-label="Add custom keyword"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {customKeywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {customKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-xs font-mono text-slate-800"
                        >
                          {kw}
                          <button
                            type="button"
                            onClick={() => removeCustomKeyword(kw)}
                            className="text-slate-400 hover:text-red-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {savedPresets.length > 0 && (
                    <div className="pt-1 space-y-1">
                      <span className="text-[10px] font-mono uppercase text-slate-400">
                        Saved Presets
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {savedPresets.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleApplyPreset(p)}
                            className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                          >
                            + {p.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Local OCR Action for Images / Scanned PDFs */}
                {(mode === "image" || mode === "pdf") && (
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <button
                      type="button"
                      onClick={handleRunOcr}
                      disabled={ocrProgress !== null}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
                    >
                      <ScanText className="w-3.5 h-3.5" />
                      {ocrProgress !== null
                        ? `Running Local OCR (${ocrProgress}%)...`
                        : "Run Local OCR"}
                      {!license.isPro && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-amber-300">
                          PRO
                        </span>
                      )}
                    </button>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      Uses in-browser WebAssembly OCR to find PII inside images
                      or scanned PDFs.
                    </p>
                  </div>
                )}
              </div>

              {/* Primary Burn-In CTA (PDF & Image) */}
              {(mode === "pdf" || mode === "image") && (
                <div className="bg-[#0F172A] text-white rounded-xl p-4 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="truncate max-w-[180px] font-mono">
                      {fileName}
                    </span>
                    <span className="font-mono text-emerald-400">
                      {activeBoxCount} box{activeBoxCount === 1 ? "" : "es"}
                    </span>
                  </div>

                  {exceedsFreePageLimit && (
                    <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px]">
                      This PDF has <strong>{pdfPages.length} pages</strong>{" "}
                      (Free tier limit: {FREE_MAX_PAGES} pages). Upgrade to Pro
                      to export unlimited pages.
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handlePermanentRedact}
                    disabled={isExporting || activeBoxCount === 0}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold transition disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    {isExporting
                      ? "Burning Permanent Pixels..."
                      : exceedsFreePageLimit
                        ? "Unlock Unlimited Export (Pro)"
                        : "Permanently Redact & Download"}
                  </button>

                  {isExporting && (
                    <p className="text-[11px] font-mono text-emerald-300 text-center">
                      {exportProgress}
                    </p>
                  )}

                  {activeBoxCount === 0 && !isExporting && (
                    <p className="text-[11px] text-slate-400 text-center">
                      Select detected PII or click &amp; drag on the document to
                      add a redaction box.
                    </p>
                  )}
                </div>
              )}
            </aside>

            {/* Right Main Viewer */}
            <section className="lg:col-span-8 xl:col-span-9 space-y-4">
              {/* Post-Redaction Verified Audit Summary Card */}
              {redactedOutput && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-bold text-sm text-emerald-950">
                          Permanent Redaction Complete &amp; Self-Verified
                        </h3>
                        <p className="text-xs text-emerald-800 mt-0.5">
                          {redactedOutput.audit.verifiedZeroExtractableText
                            ? "Verified: 0 extractable text characters remain in the exported file. All hidden layers & metadata stripped."
                            : "Pixels burned and metadata stripped locally."}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          triggerDownload(
                            redactedOutput.bytes,
                            redactedOutput.downloadName,
                            redactedOutput.mimeType
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download Again
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadAuditPdf}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        Audit Certificate (PDF)
                        {!license.isPro && (
                          <span className="text-[10px] font-mono px-1 py-0.5 rounded bg-slate-900 text-amber-300">
                            PRO
                          </span>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white/80 rounded-lg p-3 border border-emerald-200/80 font-mono">
                    <div>
                      <span className="text-slate-500 block text-[10px]">
                        CERTIFICATE ID
                      </span>
                      <span className="text-slate-900 font-semibold">
                        {redactedOutput.audit.certificateId}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">
                        REDACTED SHA-256
                      </span>
                      <span
                        className="text-slate-900 truncate block"
                        title={redactedOutput.audit.redactedSha256}
                      >
                        {redactedOutput.audit.redactedSha256.slice(0, 20)}…
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">
                        SUMMARY
                      </span>
                      <span className="text-slate-900">
                        {redactedOutput.audit.totalRedactions} scrubbed •{" "}
                        {formatBytes(redactedOutput.audit.redactedSizeBytes)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Viewer Toolbar for PDF / Image */}
              {(mode === "pdf" || mode === "image") && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-2.5 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2 text-xs text-slate-700 font-medium">
                    {mode === "pdf" ? (
                      <FileText className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-slate-500" />
                    )}
                    <span className="truncate max-w-xs">{fileName}</span>
                    {mode === "pdf" && (
                      <span className="text-slate-400">
                        ({pdfPages.length} page
                        {pdfPages.length === 1 ? "" : "s"})
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setPreviewBlackout((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      previewBlackout
                        ? "bg-[#09090B] text-white border-[#09090B]"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {previewBlackout ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        Blackout Preview ON
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        Preview Permanent Blackout
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* PDF Pages */}
              {mode === "pdf" && (
                <div className="space-y-6">
                  {pdfPages.map((page) => (
                    <DocumentCanvas
                      key={page.pageIndex}
                      pageIndex={page.pageIndex}
                      imageUrl={page.dataUrl}
                      aspectRatio={page.width / page.height}
                      boxes={allBoxes.filter(
                        (b) => b.pageIndex === page.pageIndex
                      )}
                      previewBlackout={previewBlackout}
                      onToggleBox={handleToggleBox}
                      onDeleteBox={handleDeleteBox}
                      onAddManualBox={handleAddManualBox}
                    />
                  ))}
                </div>
              )}

              {/* Image Viewer */}
              {mode === "image" && imageData && (
                <DocumentCanvas
                  pageIndex={0}
                  imageUrl={imageData.dataUrl}
                  aspectRatio={imageData.width / imageData.height}
                  boxes={allBoxes}
                  previewBlackout={previewBlackout}
                  onToggleBox={handleToggleBox}
                  onDeleteBox={handleDeleteBox}
                  onAddManualBox={handleAddManualBox}
                />
              )}

              {/* Email / Text Workspace */}
              {mode === "text" && (
                <TextEmailWorkspace
                  fileName={fileName}
                  initialText={initialText}
                  enabledCategories={enabledCategories}
                  customKeywords={customKeywords}
                  onReset={resetWorkspace}
                />
              )}

              {/* Bulk Multi-File ZIP Batch Workspace */}
              {mode === "batch" && (
                <BulkBatchWorkspace
                  enabledCategories={enabledCategories}
                  customKeywords={customKeywords}
                />
              )}
            </section>
          </div>
        )}
      </main>

      {/* Footer with Programmatic SEO Links */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
              Specialized Local Redactors:
            </span>
            {SEO_LANDING_PAGES.map((p) => (
              <Link
                key={p.slug}
                href={`/${p.slug}`}
                className="text-slate-600 hover:text-[#0F172A] hover:underline underline-offset-2"
              >
                {p.navLabel}
              </Link>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#0F172A]" />
              <span className="font-semibold text-slate-700">RedactZero</span>
              <span>— 100% Browser-Based Local-First Redaction</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/pricing" className="hover:text-[#0F172A] hover:underline">
                Pricing
              </Link>
              <Link href="/privacy" className="hover:text-[#0F172A] hover:underline">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-[#0F172A] hover:underline">
                Terms &amp; Refunds
              </Link>
              <span className="font-mono text-slate-400 hidden sm:inline">
                0 KB uploaded
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
