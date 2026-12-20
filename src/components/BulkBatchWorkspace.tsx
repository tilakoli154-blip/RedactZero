"use client";

import React, { useRef, useState } from "react";
import JSZip from "jszip";
import {
  Archive,
  CheckCircle2,
  FileText,
  FolderArchive,
  Loader2,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import {
  detectPiiInText,
  redactTextWithMatches,
  type PiiCategory,
} from "@/lib/pii";
import {
  detectPiiBoxesOnPages,
  exportPermanentlyRedactedPdf,
  loadPdfPages,
} from "@/lib/pdf-engine";
import { parseEmailOrTextFile } from "@/lib/email-engine";
import { formatBytes, sha256Hex } from "@/lib/crypto";
import { generateAuditCertificatePdf } from "@/lib/audit";
import type { AuditSummary } from "@/lib/types";

interface BatchItem {
  id: string;
  file: File;
  status: "queued" | "processing" | "done" | "error";
  redactionsCount?: number;
  error?: string;
}

interface BulkBatchWorkspaceProps {
  enabledCategories: Set<PiiCategory>;
  customKeywords: string[];
}

export function BulkBatchWorkspace({
  enabledCategories,
  customKeywords,
}: BulkBatchWorkspaceProps) {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [zipReady, setZipReady] = useState<{
    blob: Blob;
    name: string;
    fileCount: number;
    totalRedactions: number;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const valid = Array.from(fileList).filter((f) =>
      /\.(pdf|eml|txt)$/i.test(f.name)
    );
    if (valid.length === 0) return;
    setZipReady(null);
    setItems((prev) => [
      ...prev,
      ...valid.map((file, idx) => ({
        id: `${file.name}-${Date.now()}-${idx}`,
        file,
        status: "queued" as const,
      })),
    ]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    setZipReady(null);
  };

  const triggerDownload = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunBatch = async () => {
    if (items.length === 0) return;
    setIsRunning(true);
    setZipReady(null);

    const zip = new JSZip();
    const auditManifest: AuditSummary[] = [];
    let totalRedactions = 0;
    let successCount = 0;

    for (const item of items) {
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id ? { ...x, status: "processing", error: undefined } : x
        )
      );

      try {
        const lower = item.file.name.toLowerCase();
        const origBytes = new Uint8Array(await item.file.arrayBuffer());
        const originalSha256 = await sha256Hex(origBytes);

        if (lower.endsWith(".pdf")) {
          const pages = await loadPdfPages(origBytes);
          const boxes = detectPiiBoxesOnPages(
            pages,
            enabledCategories,
            customKeywords
          );
          const exported = await exportPermanentlyRedactedPdf(origBytes, boxes);
          const redactedSha256 = await sha256Hex(exported.bytes);
          const outName = item.file.name.replace(/\.pdf$/i, "") + "-redacted.pdf";

          zip.file(`redacted/${outName}`, exported.bytes);

          const counts = new Map<string, { label: string; count: number }>();
          for (const b of boxes) {
            const cur = counts.get(b.category);
            if (cur) cur.count += 1;
            else counts.set(b.category, { label: b.label, count: 1 });
          }

          const summary: AuditSummary = {
            certificateId: `RZ-${Date.now().toString(36).toUpperCase()}`,
            timestampUtc: new Date().toISOString(),
            fileName: item.file.name,
            fileType: "PDF",
            pageCount: exported.pageCount,
            originalSizeBytes: origBytes.byteLength,
            redactedSizeBytes: exported.bytes.byteLength,
            originalSha256,
            redactedSha256,
            totalRedactions: boxes.length,
            categories: Array.from(counts.entries()).map(([category, v]) => ({
              category,
              label: v.label,
              count: v.count,
            })),
            verifiedZeroExtractableText: exported.verifiedZeroText,
            metadataStripped: true,
          };

          const certPdf = await generateAuditCertificatePdf(summary);
          zip.file(
            `audit-certificates/${item.file.name.replace(/\.pdf$/i, "")}-certificate.pdf`,
            certPdf
          );

          auditManifest.push(summary);
          totalRedactions += boxes.length;
          successCount += 1;

          setItems((prev) =>
            prev.map((x) =>
              x.id === item.id
                ? { ...x, status: "done", redactionsCount: boxes.length }
                : x
            )
          );
        } else {
          const parsed = await parseEmailOrTextFile(item.file);
          const matches = detectPiiInText(
            parsed.rawText,
            enabledCategories,
            customKeywords
          );
          const redacted = redactTextWithMatches(
            parsed.rawText,
            matches,
            "label"
          );
          const outBytes = new TextEncoder().encode(redacted);
          const redactedSha256 = await sha256Hex(outBytes);
          const outName =
            item.file.name.replace(/\.(eml|txt)$/i, "") + "-redacted.txt";

          zip.file(`redacted/${outName}`, outBytes);

          const counts = new Map<string, { label: string; count: number }>();
          for (const m of matches) {
            const cur = counts.get(m.category);
            if (cur) cur.count += 1;
            else counts.set(m.category, { label: m.label, count: 1 });
          }

          const summary: AuditSummary = {
            certificateId: `RZ-${Date.now().toString(36).toUpperCase()}`,
            timestampUtc: new Date().toISOString(),
            fileName: item.file.name,
            fileType: "EMAIL/TEXT",
            pageCount: 1,
            originalSizeBytes: origBytes.byteLength,
            redactedSizeBytes: outBytes.byteLength,
            originalSha256,
            redactedSha256,
            totalRedactions: matches.length,
            categories: Array.from(counts.entries()).map(([category, v]) => ({
              category,
              label: v.label,
              count: v.count,
            })),
            verifiedZeroExtractableText: false,
            metadataStripped: true,
          };

          auditManifest.push(summary);
          totalRedactions += matches.length;
          successCount += 1;

          setItems((prev) =>
            prev.map((x) =>
              x.id === item.id
                ? { ...x, status: "done", redactionsCount: matches.length }
                : x
            )
          );
        }
      } catch (err) {
        setItems((prev) =>
          prev.map((x) =>
            x.id === item.id
              ? {
                  ...x,
                  status: "error",
                  error:
                    err instanceof Error ? err.message : "Processing failed",
                }
              : x
          )
        );
      }
    }

    if (successCount > 0) {
      zip.file(
        "batch-audit-manifest.json",
        JSON.stringify(
          {
            generatedAtUtc: new Date().toISOString(),
            processedLocally: true,
            filesProcessed: successCount,
            totalRedactions,
            files: auditManifest,
          },
          null,
          2
        )
      );

      const blob = await zip.generateAsync({ type: "blob" });
      const zipName = `redactzero-batch-${Date.now()}.zip`;
      setZipReady({
        blob,
        name: zipName,
        fileCount: successCount,
        totalRedactions,
      });
      triggerDownload(blob, zipName);
    }

    setIsRunning(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full mb-1.5">
              <FolderArchive className="w-3.5 h-3.5" />
              LOCAL BULK ZIP BATCH ENGINE
            </div>
            <h2 className="text-lg font-bold text-[#0F172A]">
              Bulk Multi-File Permanent Redaction
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Queue multiple PDFs, .EML emails, or .TXT files. All files are
              permanently scrubbed locally and exported in one ZIP with SHA-256
              Audit Certificates.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".pdf,.eml,.txt"
              onChange={(e) => addFiles(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={isRunning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Add Files
            </button>
            <button
              type="button"
              onClick={handleRunBatch}
              disabled={isRunning || items.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {isRunning ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Redacting Batch...
                </>
              ) : (
                <>
                  <Archive className="w-3.5 h-3.5" />
                  Redact All &amp; Download ZIP ({items.length})
                </>
              )}
            </button>
          </div>
        </div>

        {zipReady && (
          <div className="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>
                <strong>{zipReady.fileCount} files</strong> permanently redacted
                ({zipReady.totalRedactions} total PII regions scrubbed) + audit
                manifest packaged locally.
              </span>
            </div>
            <button
              type="button"
              onClick={() => triggerDownload(zipReady.blob, zipReady.name)}
              className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
            >
              Download ZIP Again
            </button>
          </div>
        )}

        {items.length === 0 ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 rounded-xl p-10 text-center cursor-pointer hover:border-slate-400 transition"
          >
            <FolderArchive className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-800">
              Drop multiple PDFs, .EML, or .TXT files here
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Uses your active PII toggles &amp; custom keywords from the left
              sidebar
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {items.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-3 bg-white text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">
                      {item.file.name}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500">
                      {formatBytes(item.file.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {item.status === "queued" && (
                    <span className="font-mono text-slate-500">Queued</span>
                  )}
                  {item.status === "processing" && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-amber-700">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Scrubbing...
                    </span>
                  )}
                  {item.status === "done" && (
                    <span className="inline-flex items-center gap-1 font-mono text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {item.redactionsCount} scrubbed
                    </span>
                  )}
                  {item.status === "error" && (
                    <span className="inline-flex items-center gap-1 text-red-600">
                      <XCircle className="w-3.5 h-3.5" />
                      {item.error}
                    </span>
                  )}

                  {!isRunning && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-slate-400 hover:text-red-600"
                      aria-label="Remove file from batch"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
