import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy — RedactZero",
  description:
    "RedactZero is a 100% free, client-side document redactor. All processing happens locally inside your browser with zero file uploads.",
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
              RedactZero is a free, 100% client-side, local-first web utility.
              All PDF rendering, PII detection, WebAssembly OCR, email parsing,
              pixel burn-in, bulk ZIP packaging, and SHA-256 Audit Certificate
              generation execute strictly inside your local web browser memory.
              <strong>
                {" "}
                Your documents, images, emails, and extracted text are never
                uploaded, transmitted, logged, or stored on any server.
              </strong>
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              2. No Accounts or Tracking
            </h2>
            <p>
              RedactZero requires no user account, no login, and collects no
              personal information. If you save Custom Keyword Presets, they are
              stored solely in your browser&apos;s <code>localStorage</code> and
              never leave your device.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              3. Verify It Yourself
            </h2>
            <p>
              After loading RedactZero, you can disconnect your internet
              connection (Airplane Mode) or inspect your browser&apos;s Network
              tab in DevTools to verify that 0 bytes of document data are ever
              transmitted.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
