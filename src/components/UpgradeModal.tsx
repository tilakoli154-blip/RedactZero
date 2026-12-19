"use client";

import React, { useState } from "react";
import { Check, KeyRound, ShieldCheck, Sparkles, X } from "lucide-react";
import {
  saveStoredLicense,
  validateLicenseKey,
  type LicenseState,
} from "@/lib/license";

interface UpgradeModalProps {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onActivated: (license: LicenseState) => void;
}

export function UpgradeModal({
  open,
  reason,
  onClose,
  onActivated,
}: UpgradeModalProps) {
  const [keyInput, setKeyInput] = useState("");
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const checkoutPass =
    process.env.NEXT_PUBLIC_LS_CHECKOUT_PASS || "#configure-lemon-squeezy";
  const checkoutPro =
    process.env.NEXT_PUBLIC_LS_CHECKOUT_PRO || "#configure-lemon-squeezy";
  const checkoutTeam =
    process.env.NEXT_PUBLIC_LS_CHECKOUT_TEAM || "#configure-lemon-squeezy";

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setValidating(true);
    try {
      const res = await validateLicenseKey(keyInput);
      if (!res.valid) {
        setError(res.error || "Invalid license key.");
        return;
      }
      const next: LicenseState = {
        isPro: true,
        licenseKey: keyInput.trim(),
        planName: res.planName || "Pro",
        activatedAt: new Date().toISOString(),
      };
      saveStoredLicense(next);
      onActivated(next);
      setKeyInput("");
      onClose();
    } catch {
      setError("Network error while validating key.");
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full overflow-hidden my-8">
        <div className="bg-[#0F172A] text-white px-6 py-5 flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-mono font-semibold mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              UNLOCK REDACTZERO PRO
            </div>
            <h2 className="text-xl font-bold tracking-tight">
              Unlimited Pages, Bulk ZIP Batching, Local OCR &amp; Audit
              Certificates
            </h2>
            {reason && (
              <p className="text-xs text-amber-300 mt-1.5 font-medium">
                {reason}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1"
            aria-label="Close upgrade modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 24-Hour Pass */}
            <div className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  24-Hour Pass
                </h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-slate-900">$12</span>
                  <span className="text-xs text-slate-500">one-time</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Ideal for a single mortgage, tax, or DSAR pack.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-slate-700">
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Unlimited PDF pages
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Bulk multi-file ZIP export
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    SHA-256 Audit Certificates
                  </li>
                </ul>
              </div>
              <a
                href={checkoutPass}
                target="_blank"
                rel="noreferrer"
                className="mt-5 block text-center px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Buy 24-Hour Pass
              </a>
            </div>

            {/* Pro Monthly */}
            <div className="rounded-xl border-2 border-[#0F172A] bg-slate-50/70 p-4 flex flex-col justify-between relative">
              <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wide">
                Most Popular
              </span>
              <div>
                <h3 className="font-bold text-sm text-slate-900">Pro</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-slate-900">$29</span>
                  <span className="text-xs text-slate-500">/month</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  For HR managers, accountants &amp; solo attorneys.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-slate-700">
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Unlimited pages &amp; bulk ZIP batching
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    In-browser Local OCR (Tesseract)
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Saved custom keyword presets
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    SHA-256 Audit Certificate PDFs
                  </li>
                </ul>
              </div>
              <a
                href={checkoutPro}
                target="_blank"
                rel="noreferrer"
                className="mt-5 block text-center px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
              >
                Upgrade to Pro
              </a>
            </div>

            {/* Team */}
            <div className="rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Team &amp; Compliance
                </h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-slate-900">$79</span>
                  <span className="text-xs text-slate-500">/mo (5 seats)</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  For law firms, accounting practices &amp; HR teams.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-slate-700">
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Everything in Pro for 5 seats
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Exportable team preset packs
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Invoice billing &amp; priority support
                  </li>
                </ul>
              </div>
              <a
                href={checkoutTeam}
                target="_blank"
                rel="noreferrer"
                className="mt-5 block text-center px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Get Team Plan
              </a>
            </div>
          </div>

          {/* License Key Activation */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <KeyRound className="w-4 h-4 text-slate-600" />
                Already have a Lemon Squeezy license key?
              </div>
              <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Demo key: REDACT-DEMO-PRO
              </span>
            </div>

            <form onSubmit={handleActivate} className="flex gap-2">
              <input
                type="text"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="Enter license key (e.g. REDACT-DEMO-PRO)"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono focus:outline-none focus:border-[#0F172A]"
              />
              <button
                type="submit"
                disabled={validating || !keyInput.trim()}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {validating ? "Validating..." : "Activate Key"}
              </button>
            </form>

            {error && (
              <p className="text-xs text-red-600 mt-2 font-medium">{error}</p>
            )}
            <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              License validation only checks your key—your documents still never
              leave your browser.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
