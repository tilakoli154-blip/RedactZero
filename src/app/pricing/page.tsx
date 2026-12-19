import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Check, Shield, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Pricing — RedactZero",
  description:
    "Simple, transparent pricing for RedactZero. Free for single-document redactions up to 3 pages; Pro and Team plans for bulk ZIP batching, Local OCR, and SHA-256 Audit Certificates.",
};

export default function PricingPage() {
  const checkoutPass =
    process.env.NEXT_PUBLIC_LS_CHECKOUT_PASS || "/#upgrade";
  const checkoutPro =
    process.env.NEXT_PUBLIC_LS_CHECKOUT_PRO || "/#upgrade";
  const checkoutTeam =
    process.env.NEXT_PUBLIC_LS_CHECKOUT_TEAM || "/#upgrade";

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-base">
            <div className="w-8 h-8 rounded-lg bg-[#0F172A] text-white flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            RedactZero
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#0F172A]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Redactor
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            100% Local-First • Zero Watermarks on Any Tier
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Simple, transparent pricing for privacy-first teams
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Start redacting for free with no signup. Upgrade only when you need
            unlimited pages, bulk ZIP batching, Local OCR, or SHA-256 Audit
            Certificates.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Free */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <h2 className="font-bold text-base">Free</h2>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-bold">$0</span>
                <span className="text-xs text-slate-500">forever</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                No account required. Ideal for quick one-off documents.
              </p>
              <ul className="mt-6 space-y-2.5 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Up to 3 pages per PDF
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Auto-detect PII (Email, SSN, IBAN, Card)
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  True pixel-level permanent redaction
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Zero watermarks &amp; 0 KB uploaded
                </li>
              </ul>
            </div>
            <Link
              href="/"
              className="mt-8 block text-center px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50"
            >
              Start Redacting Free
            </Link>
          </div>

          {/* 24-Hour Pass */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <h2 className="font-bold text-base">24-Hour Pass</h2>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-bold">$12</span>
                <span className="text-xs text-slate-500">one-time</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Full Pro access for a single urgent mortgage, tax, or DSAR pack.
              </p>
              <ul className="mt-6 space-y-2.5 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Unlimited PDF pages
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Bulk multi-file ZIP batch export
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  In-browser Local OCR (Tesseract)
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  SHA-256 Audit Certificate PDFs
                </li>
              </ul>
            </div>
            <a
              href={checkoutPass}
              className="mt-8 block text-center px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50"
            >
              Buy 24-Hour Pass
            </a>
          </div>

          {/* Pro */}
          <div className="bg-white rounded-2xl border-2 border-[#0F172A] p-6 flex flex-col justify-between relative shadow-sm">
            <span className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wide">
              Most Popular
            </span>
            <div>
              <h2 className="font-bold text-base">Pro</h2>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-bold">$29</span>
                <span className="text-xs text-slate-500">/month</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                For HR managers, independent accountants, and solo attorneys.
              </p>
              <ul className="mt-6 space-y-2.5 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Unlimited pages &amp; bulk ZIP batching
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  In-browser Local OCR for scanned PDFs
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Saved custom keyword presets
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  SHA-256 Audit Certificate PDFs
                </li>
              </ul>
            </div>
            <a
              href={checkoutPro}
              className="mt-8 block text-center px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800"
            >
              Subscribe to Pro
            </a>
          </div>

          {/* Team */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <h2 className="font-bold text-base">Team &amp; Compliance</h2>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-bold">$79</span>
                <span className="text-xs text-slate-500">/mo (5 seats)</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                For boutique law firms, accounting practices, and People Ops
                teams.
              </p>
              <ul className="mt-6 space-y-2.5 text-xs text-slate-700">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Everything in Pro for up to 5 seats
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Shared compliance preset packs
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  Priority email support &amp; VAT invoices
                </li>
              </ul>
            </div>
            <a
              href={checkoutTeam}
              className="mt-8 block text-center px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50"
            >
              Get Team Plan
            </a>
          </div>
        </div>

        <div className="mt-10 text-center text-xs text-slate-500 space-y-1">
          <p>
            Payments and global VAT/sales tax are securely processed by Lemon
            Squeezy (Merchant of Record).
          </p>
          <p>
            Cancel anytime. Backed by our{" "}
            <Link href="/terms#refunds" className="underline text-slate-700">
              14-Day Money-Back Guarantee
            </Link>
            .
          </p>
        </div>
      </main>
    </div>
  );
}
