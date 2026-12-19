"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileCheck2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  detectPiiInText,
  redactTextWithMatches,
  type PiiCategory,
} from "@/lib/pii";
import { sha256Hex } from "@/lib/crypto";
import { generateAuditCertificatePdf } from "@/lib/audit";
import type { AuditSummary } from "@/lib/types";

interface TextEmailWorkspaceProps {
  fileName: string;
  initialText: string;
  enabledCategories: Set<PiiCategory>;
  customKeywords: string[];
  onReset: () => void;
}

export function TextEmailWorkspace({
  fileName,
  initialText,
  enabledCategories,
  customKeywords,
}: TextEmailWorkspaceProps) {
  const [sourceText, setSourceText] = useState(initialText);
  const [style, setStyle] = useState<"label" | "block">("label");
  const [copied, setCopied] = useState(false);
  const [auditSummary, setAuditSummary] = useState<AuditSummary | null>(null);

  const matches = useMemo(
    () => detectPiiInText(sourceText, enabledCategories, customKeywords),
    [sourceText, enabledCategories, customKeywords]
  );

  const redactedText = useMemo(
    () => redactTextWithMatches(sourceText, matches, style),
    [sourceText, matches, style]
  );

  const triggerDownload = (bytes: Uint8Array, name: string, mime: string) => {
    const blob = new Blob([new Uint8Array(bytes)], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildAuditSummary = async (): Promise<AuditSummary> => {
    const origBytes = new TextEncoder().encode(sourceText);
    const redBytes = new TextEncoder().encode(redactedText);
    const [originalSha256, redactedSha256] = await Promise.all([
      sha256Hex(origBytes),
      sha256Hex(redBytes),
    ]);

    const counts = new Map<string, { label: string; count: number }>();
    for (const m of matches) {
      const existing = counts.get(m.category);
      if (existing) existing.count += 1;
      else counts.set(m.category, { label: m.label, count: 1 });
    }

    const summary: AuditSummary = {
      certificateId: `RZ-${Date.now().toString(36).toUpperCase()}`,
      timestampUtc: new Date().toISOString(),
      fileName,
      fileType: "EMAIL/TEXT",
      pageCount: 1,
      originalSizeBytes: origBytes.byteLength,
      redactedSizeBytes: redBytes.byteLength,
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
    setAuditSummary(summary);
    return summary;
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(redactedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadTxt = async () => {
    await buildAuditSummary();
    const outName = fileName.replace(/\.(eml|txt)$/i, "") + "-redacted.txt";
    triggerDownload(
      new TextEncoder().encode(redactedText),
      outName,
      "text/plain;charset=utf-8"
    );
  };

  const handleDownloadAudit = async () => {
    const summary = auditSummary ?? (await buildAuditSummary());
    const pdfBytes = await generateAuditCertificatePdf(summary);
    triggerDownload(
      pdfBytes,
      `${summary.certificateId}-audit-certificate.pdf`,
      "application/pdf"
    );
  };

  const loadSampleEmail = () => {
    setSourceText(
      `From: Sarah Jenkins <s.jenkins@acmecorp.com>
To: Payroll Desk <payroll@acmecorp.com>
Date: Thu, 19 Dec 2026 14:22:10 +0000
Subject: Re: Urgent DSAR & Bank Update for Jordan Vance

Hi Team,

Please update the direct deposit details for Jordan Vance (SSN: 123-45-6789, UK NI: QQ 12 34 56 C).
New IBAN: GB29 NWBK 6016 1331 9268 19
Backup corporate card on file: 4532-0151-1283-0366
You can reach him at +1 (415) 555-0198 or j.vance.private@gmail.com.

Best,
Sarah`
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-50 text-red-700 text-xs font-mono font-semibold border border-red-200">
            {matches.length} PII match{matches.length === 1 ? "" : "es"} detected
          </span>
          <div className="flex items-center rounded-lg border border-slate-200 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setStyle("label")}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                style === "label"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              [REDACTED:TYPE]
            </button>
            <button
              type="button"
              onClick={() => setStyle("block")}
              className={`px-2.5 py-1 rounded-md font-medium transition ${
                style === "block"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              ████████
            </button>
          </div>
          {!sourceText.trim() && (
            <button
              type="button"
              onClick={loadSampleEmail}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-950 underline underline-offset-2"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Insert sample email
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!redactedText}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Redacted
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            disabled={!redactedText}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" />
            Download .TXT
          </button>
          <button
            type="button"
            onClick={handleDownloadAudit}
            disabled={!redactedText}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 disabled:opacity-40"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            Audit PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
              Original Text / Email
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              {fileName}
            </span>
          </div>
          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder="Paste an email thread, support ticket, or raw text here..."
            rows={16}
            className="w-full p-4 text-sm font-mono text-slate-800 focus:outline-none resize-y"
          />
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 bg-emerald-50/70 border-b border-emerald-200 flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-900 uppercase tracking-wide flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Scrubbed Output (Live Preview)
            </span>
            <span className="text-[11px] font-mono text-emerald-700">
              0 KB uploaded
            </span>
          </div>
          <pre className="w-full p-4 text-sm font-mono text-slate-900 whitespace-pre-wrap break-words flex-1 min-h-[24rem] bg-slate-50/40">
            {redactedText || (
              <span className="text-slate-400">
                Redacted output will appear here instantly...
              </span>
            )}
          </pre>
        </div>
      </div>
    </div>
  );
}
