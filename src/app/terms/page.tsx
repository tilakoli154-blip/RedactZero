import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Use — RedactZero",
  description: "Terms of use for RedactZero, a free local-first document redactor.",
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
            <h1 className="text-2xl font-bold text-[#0F172A]">Terms of Use</h1>
            <p className="text-xs font-mono text-slate-500 mt-1">
              Last Updated: December 2026
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              1. Free Non-Commercial Utility
            </h2>
            <p>
              RedactZero is provided free of charge on an &ldquo;as-is&rdquo;
              basis as a local-first browser privacy utility.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              2. User Verification Responsibility
            </h2>
            <p>
              While RedactZero uses automated pattern matching, local OCR, and
              pixel-level rasterization to permanently remove detected sensitive
              information, automated PII detection may not identify every
              context-specific identifier. You are solely responsible for
              visually reviewing your redacted output before sharing or filing
              any document.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">
              3. Limitation of Liability
            </h2>
            <p>
              To the maximum extent permitted by law, RedactZero and its authors
              shall not be liable for any direct, indirect, incidental, or
              consequential damages resulting from the use or inability to use
              this tool.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
