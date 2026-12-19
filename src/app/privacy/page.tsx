import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy — RedactZero",
  description:
    "RedactZero processes all documents 100% locally inside your browser. We never upload, store, or inspect your files.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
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

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12">
        <article className="bg-white rounded-2xl border border-slate-200 p-8 space-y-6 text-sm text-slate-700 leading-relaxed">
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A]">
              Privacy Policy
            </h1>
            <p className="text-xs font-mono text-slate-500 mt-1">
              Last Updated: December 2026
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              1. Zero-Upload Local Architecture
            </h2>
            <p>
              RedactZero is built on a 100% client-side, local-first
              architecture. All PDF rendering, PII detection, WebAssembly OCR,
              email parsing, pixel burn-in, and SHA-256 Audit Certificate
              generation execute strictly inside your local web browser memory.
              <strong>
                {" "}
                Your documents, images, emails, and extracted text are never
                uploaded, transmitted, logged, or stored on our servers.
              </strong>
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              2. Local Browser Storage
            </h2>
            <p>
              If you activate a Pro license key or save Custom Keyword Presets,
              those settings are stored solely in your browser&apos;s{" "}
              <code>localStorage</code>. You can clear them at any time by
              deactivating your key or clearing your browser data.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              3. Billing &amp; License Validation
            </h2>
            <p>
              Paid plans (24-Hour Pass, Pro, and Team) are processed by{" "}
              <strong>Lemon Squeezy</strong> acting as our Merchant of Record.
              When you purchase a plan, Lemon Squeezy collects your payment and
              billing information under their privacy policy. When you activate
              a license key inside RedactZero, only the license key string is
              sent to verify entitlement—never any file or document content.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              4. GDPR &amp; HIPAA Note
            </h2>
            <p>
              Because RedactZero never receives, processes, or stores personal
              data or Protected Health Information (PHI) from your documents on
              any remote server, our infrastructure does not act as a data
              sub-processor for your redacted files.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">5. Contact</h2>
            <p>
              For privacy inquiries or data requests regarding billing records,
              contact us via the support email listed on your Lemon Squeezy
              receipt.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
