import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service & Refund Policy — RedactZero",
  description:
    "Terms of Service, software license terms, and 14-day refund policy for RedactZero.",
};

export default function TermsPage() {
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
              Terms of Service &amp; Refund Policy
            </h1>
            <p className="text-xs font-mono text-slate-500 mt-1">
              Last Updated: December 2026
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or using RedactZero, you agree to be bound by these
              Terms of Service. RedactZero is a browser-based document redaction
              software utility provided on an &ldquo;as-is&rdquo; basis.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              2. User Verification Responsibility
            </h2>
            <p>
              While RedactZero uses automated pattern matching, OCR, and
              pixel-level rasterization to permanently remove detected sensitive
              information, automated PII detection may not identify every
              context-specific identifier. You are solely responsible for
              visually reviewing your redacted output before sharing or filing
              any document.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              3. Subscriptions &amp; Licensing
            </h2>
            <p>
              Pro and Team subscriptions renew monthly or annually until
              canceled via your Lemon Squeezy customer portal. License keys are
              licensed for the seat count specified on your plan and may not be
              publicly redistributed.
            </p>
          </section>

          <section id="refunds" className="space-y-2 scroll-mt-20">
            <h2 className="text-base font-bold text-[#0F172A]">
              4. Refund Policy (14-Day Money-Back Guarantee)
            </h2>
            <p>
              We stand behind RedactZero. If you purchase a Pro or Team
              subscription and are not satisfied for any reason, reply to your
              Lemon Squeezy receipt within <strong>14 days</strong> of purchase
              for a full refund—no questions asked. For 24-Hour Passes, if a
              technical issue prevented you from redacting your document,
              contact us within 14 days for a full refund.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              5. Limitation of Liability
            </h2>
            <p>
              To the maximum extent permitted by law, RedactZero shall not be
              liable for any indirect, incidental, special, or consequential
              damages resulting from the use or inability to use the software.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
