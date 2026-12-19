import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RedactZero — Instant Local-First Document & Email Redactor",
  description:
    "Permanently redact PDFs, images, and emails 100% locally in your browser. Zero uploads, pixel-level destruction, metadata scrubbing, and SHA-256 audit certificates.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F8FAFC] text-[#0F172A] font-sans">
        {children}
      </body>
    </html>
  );
}
