import type { PiiCategory } from "./pii";

export interface SeoLandingPageConfig {
  slug: string;
  navLabel: string;
  title: string;
  metaDescription: string;
  badge: string;
  headline: string;
  subheadline: string;
  presetCategories: PiiCategory[];
  suggestedKeywords: string[];
  compliancePoints: { title: string; body: string }[];
  faq: { q: string; a: string }[];
}

export const SEO_LANDING_PAGES: SeoLandingPageConfig[] = [
  {
    slug: "redact-bank-statement",
    navLabel: "Bank Statements",
    title: "Redact Bank Statement PDF Online Safely (Zero Upload) — RedactZero",
    metaDescription:
      "Permanently redact account numbers, IBANs, card numbers, and transactions from bank statement PDFs 100% locally in your browser. No upload required.",
    badge: "Bank Statement Preset • IBAN & Card Auto-Detect Active",
    headline:
      "Redact bank statement PDFs safely—without uploading your finances.",
    subheadline:
      "Pre-configured to auto-detect IBANs, payment cards, phone numbers, and emails. Draw manual boxes over sensitive transactions, burn pixels permanently, and share with lenders or auditors safely.",
    presetCategories: ["iban", "card", "email", "phone", "custom"],
    suggestedKeywords: ["Sort Code", "Account No"],
    compliancePoints: [
      {
        title: "Why standard PDF editors leak bank data",
        body: "Drawing black shapes in macOS Preview or free PDF tools leaves the underlying account number selectable in the text layer. RedactZero rasterizes every page and rebuilds a clean-room PDF with zero text layer.",
      },
      {
        title: "Built for accountants & mortgage applicants",
        body: "Process multi-page bank statements locally in seconds without risking client confidentiality or violating financial data-handling policies.",
      },
      {
        title: "Verifiable zero-upload privacy",
        body: "Disconnect your Wi-Fi after loading this page—the bank statement redactor still works 100% offline.",
      },
    ],
    faq: [
      {
        q: "Can a lender or recipient copy-paste text under the black bars?",
        a: "No. RedactZero flattens each page to a high-DPI image, burns solid black pixels directly over the sensitive data, and verifies 0 extractable characters remain in the exported PDF.",
      },
      {
        q: "Can I hide individual transaction lines on a bank statement?",
        a: "Yes. Simply click and drag anywhere on the statement to draw manual redaction boxes over merchant names or amounts.",
      },
    ],
  },
  {
    slug: "gdpr-dsar-redactor",
    navLabel: "GDPR DSAR",
    title: "GDPR DSAR Document Redaction Tool (100% Local) — RedactZero",
    metaDescription:
      "Redact third-party personal data for GDPR Data Subject Access Requests (DSARs) 100% in-browser with SHA-256 Audit Certificates.",
    badge: "GDPR Article 15 Preset • Third-Party PII Scrubbing",
    headline:
      "Complete GDPR DSAR redactions in minutes—with zero third-party data processors.",
    subheadline:
      "Because files never leave your browser, you don't need a new Data Processing Agreement (DPA) to scrub third-party emails, UK NI numbers, phone numbers, and dates from DSAR packs.",
    presetCategories: ["email", "phone", "uk_ni", "ssn", "iban", "dob", "custom"],
    suggestedKeywords: [],
    compliancePoints: [
      {
        title: "No sub-processor / DPA required",
        body: "All redaction runs strictly in local browser memory. Zero bytes of employee or customer PII are transmitted to external servers.",
      },
      {
        title: "Audit-ready SHA-256 Certificate",
        body: "Export a 1-page Certificate of Permanent Redaction showing original and scrubbed file hashes and entity counts without logging any raw PII.",
      },
      {
        title: "Bulk ZIP batch processing",
        body: "Scrub an entire folder of HR PDFs, emails, and screenshots in one local batch and download a clean ZIP archive.",
      },
    ],
    faq: [
      {
        q: "Does RedactZero store any DSAR files or audit logs on a server?",
        a: "Never. Both the redacted files and the SHA-256 Audit Certificate are generated locally in your browser.",
      },
    ],
  },
  {
    slug: "redact-ssn-pdf",
    navLabel: "SSN & Tax Forms",
    title: "Redact SSN from Tax Return & W-2 PDF Safely — RedactZero",
    metaDescription:
      "Auto-detect and permanently destroy US Social Security Numbers (SSNs) from tax returns, W-2s, and 1099 PDFs locally in your browser.",
    badge: "Tax & SSN Preset • US SSN & DOB Auto-Detect Active",
    headline:
      "Permanently scrub SSNs from tax returns and W-2s—without uploading them.",
    subheadline:
      "Automatically detects XXX-XX-XXXX Social Security Numbers, dates of birth, and contact info, then burns them out at the pixel level and strips hidden PDF metadata.",
    presetCategories: ["ssn", "dob", "phone", "email", "iban", "custom"],
    suggestedKeywords: [],
    compliancePoints: [
      {
        title: "Strips XMP & PDF form metadata",
        body: "Tax software often embeds taxpayer names and SSNs inside PDF form fields and XMP metadata. Our clean-room rebuild destroys all hidden fields.",
      },
      {
        title: "Supports scanned W-2s & 1099s",
        body: "Run in-browser WebAssembly OCR to locate and scrub SSNs even inside photographed or scanned tax documents.",
      },
      {
        title: "Instant self-verification",
        body: "Every exported PDF is automatically checked to guarantee zero extractable text characters remain.",
      },
    ],
    faq: [
      {
        q: "Is it safe to redact my tax return in a web browser?",
        a: "With RedactZero, yes—because nothing is uploaded. All processing happens locally on your own CPU/RAM, and you can verify 0 KB uploaded in Chrome DevTools.",
      },
    ],
  },
  {
    slug: "anonymize-resume-pdf",
    navLabel: "Blind Hiring CVs",
    title: "Anonymize CV & Resume PDFs for Blind Hiring — RedactZero",
    metaDescription:
      "Remove candidate emails, phone numbers, dates, and names from resume PDFs locally for bias-free blind hiring workflows.",
    badge: "Blind Hiring Preset • Candidate Contact Scrubbing",
    headline:
      "Anonymize candidate CVs & resumes for blind hiring—in seconds.",
    subheadline:
      "Auto-scrub email addresses, phone numbers, dates, and candidate names (via Custom Keywords) before sharing resumes with hiring panels.",
    presetCategories: ["email", "phone", "dob", "custom"],
    suggestedKeywords: [],
    compliancePoints: [
      {
        title: "Fast custom name scrubbing",
        body: "Type the candidate's name and university into Custom Keywords to automatically highlight and blackout every occurrence across all pages.",
      },
      {
        title: "Privacy-first recruiting",
        body: "Keep candidate personal data inside your HR team's device—never upload CVs to ad-supported free PDF websites.",
      },
      {
        title: "Clean, readable panel copies",
        body: "High-DPI rasterization preserves layout, typography, and formatting while permanently removing identifying details.",
      },
    ],
    faq: [
      {
        q: "Can I anonymize multiple candidate resumes at once?",
        a: "Yes! Switch to Bulk ZIP Batch mode to scrub multiple resumes in one go and download a single anonymized ZIP file.",
      },
    ],
  },
  {
    slug: "redact-email-eml",
    navLabel: "Email (.EML)",
    title: "Redact Email Threads (.EML) Safely Before Sharing — RedactZero",
    metaDescription:
      "Parse .eml files locally, strip tracking pixels and HTML, and redact emails, phone numbers, SSNs, and IBANs before sharing threads.",
    badge: "Email & .EML Preset • Header & Body PII Scrubbing",
    headline:
      "Redact sensitive email threads (.EML) locally before legal or HR sharing.",
    subheadline:
      "Drop an exported .eml file or paste raw email text. RedactZero strips hidden HTML/tracking pixels and replaces PII with clean [REDACTED] tags or solid blocks.",
    presetCategories: ["email", "phone", "card", "ssn", "uk_ni", "iban", "custom"],
    suggestedKeywords: [],
    compliancePoints: [
      {
        title: "Native .EML header parsing",
        body: "Extracts From, To, CC, Date, Subject, and body locally via client-side MIME parsing so you can scrub addresses across the entire thread.",
      },
      {
        title: "Strips tracking pixels & hidden HTML",
        body: "Automatically removes hidden images, scripts, and invisible HTML spans before generating your clean text export.",
      },
      {
        title: "Export with SHA-256 Audit Proof",
        body: "Download both the scrubbed .txt file and a 1-page Certificate of Redaction for compliance records.",
      },
    ],
    faq: [
      {
        q: "Can I choose between [REDACTED:EMAIL] labels and solid black blocks?",
        a: "Yes—toggle between labeled tags and solid ████████ blocks with one click in the live side-by-side preview.",
      },
    ],
  },
  {
    slug: "hipaa-safe-pdf-redactor",
    navLabel: "HIPAA Safe",
    title: "HIPAA-Safe PDF Redactor (No Upload, 100% Local) — RedactZero",
    metaDescription:
      "Redact PHI (Protected Health Information) from medical PDFs and images 100% locally in your browser with zero cloud uploads.",
    badge: "HIPAA Safe Harbor Preset • Zero-Upload PHI Scrubbing",
    headline:
      "HIPAA-safe PDF redaction that never transmits a single byte of PHI.",
    subheadline:
      "Scrub SSNs, dates, phone numbers, emails, IP addresses, and patient names locally in your browser—no BAA required because no data ever touches our servers.",
    presetCategories: ["ssn", "dob", "phone", "email", "ip", "custom"],
    suggestedKeywords: [],
    compliancePoints: [
      {
        title: "Zero PHI transmission",
        body: "All rendering, OCR, and pixel-level redaction execute strictly inside the local browser sandbox.",
      },
      {
        title: "Permanent metadata & text destruction",
        body: "Eliminates hidden EHR export metadata, form layers, and selectable text streams under redacted areas.",
      },
      {
        title: "Verifiable audit trail",
        body: "Generate a local SHA-256 Audit Certificate documenting what PHI categories were scrubbed without recording any patient identifiers.",
      },
    ],
    faq: [
      {
        q: "Do we need a BAA to use RedactZero?",
        a: "Because RedactZero processes files 100% client-side and never receives, stores, or transmits PHI, our servers never act as a Business Associate for your documents.",
      },
    ],
  },
];

export function getSeoPageBySlug(
  slug: string
): SeoLandingPageConfig | undefined {
  return SEO_LANDING_PAGES.find((p) => p.slug === slug);
}
