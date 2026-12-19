export type PiiCategory =
  | "email"
  | "phone"
  | "card"
  | "ssn"
  | "uk_ni"
  | "iban"
  | "dob"
  | "ip"
  | "custom";

export interface PiiCategoryMeta {
  id: PiiCategory;
  label: string;
  shortLabel: string;
  description: string;
  defaultEnabled: boolean;
}

export interface PiiMatch {
  id: string;
  category: PiiCategory;
  label: string;
  value: string;
  start: number;
  end: number;
}

export const PII_CATEGORIES: PiiCategoryMeta[] = [
  {
    id: "email",
    label: "Email Addresses",
    shortLabel: "EMAIL",
    description: "Standard email addresses",
    defaultEnabled: true,
  },
  {
    id: "phone",
    label: "Phone Numbers",
    shortLabel: "PHONE",
    description: "US, UK, and international phone formats",
    defaultEnabled: true,
  },
  {
    id: "card",
    label: "Payment Cards",
    shortLabel: "CARD",
    description: "Luhn-verified 13–19 digit card numbers",
    defaultEnabled: true,
  },
  {
    id: "ssn",
    label: "US SSN",
    shortLabel: "SSN",
    description: "US Social Security Numbers (XXX-XX-XXXX)",
    defaultEnabled: true,
  },
  {
    id: "uk_ni",
    label: "UK National Insurance",
    shortLabel: "UK NI",
    description: "UK National Insurance numbers",
    defaultEnabled: true,
  },
  {
    id: "iban",
    label: "IBAN / Bank Accounts",
    shortLabel: "IBAN",
    description: "International Bank Account Numbers",
    defaultEnabled: true,
  },
  {
    id: "dob",
    label: "Dates",
    shortLabel: "DATE",
    description: "Numeric dates (DD/MM/YYYY, YYYY-MM-DD)",
    defaultEnabled: false,
  },
  {
    id: "ip",
    label: "IPv4 Addresses",
    shortLabel: "IP",
    description: "IPv4 network addresses",
    defaultEnabled: false,
  },
  {
    id: "custom",
    label: "Custom Keywords",
    shortLabel: "CUSTOM",
    description: "Names, case IDs, or project codenames",
    defaultEnabled: true,
  },
];

export const DEFAULT_ENABLED_CATEGORIES = new Set<PiiCategory>(
  PII_CATEGORIES.filter((c) => c.defaultEnabled).map((c) => c.id)
);

function isValidLuhn(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface PatternSpec {
  category: PiiCategory;
  label: string;
  regex: RegExp;
  validate?: (match: string) => boolean;
}

const PATTERNS: PatternSpec[] = [
  {
    category: "email",
    label: "EMAIL",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    category: "ssn",
    label: "SSN",
    regex: /\b(?!000|666|9\d{2})\d{3}[-\s](?!00)\d{2}[-\s](?!0000)\d{4}\b/g,
  },
  {
    category: "uk_ni",
    label: "UK NI",
    regex:
      /\b[A-CEGHJ-PR-TW-Z]{2}\s?\d{2}\s?\d{2}\s?\d{2}\s?[A-D]\b/gi,
  },
  {
    category: "iban",
    label: "IBAN",
    regex: /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g,
    validate: (m) => {
      const compact = m.replace(/\s/g, "");
      return compact.length >= 15 && compact.length <= 34;
    },
  },
  {
    category: "card",
    label: "CARD",
    regex: /\b(?:\d[ -]*?){13,19}\b/g,
    validate: (m) => isValidLuhn(m),
  },
  {
    category: "phone",
    label: "PHONE",
    regex:
      /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]\d{3,4}[\s.-]\d{3,4}\b/g,
    validate: (m) => {
      const digits = m.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15 && !isValidLuhn(m);
    },
  },
  {
    category: "dob",
    label: "DATE",
    regex:
      /\b(?:\d{4}[-/]\d{2}[-/]\d{2}|\d{2}[-/]\d{2}[-/]\d{4})\b/g,
  },
  {
    category: "ip",
    label: "IP",
    regex:
      /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g,
  },
];

export function detectPiiInText(
  text: string,
  enabledCategories: Set<PiiCategory>,
  customKeywords: string[] = []
): PiiMatch[] {
  if (!text) return [];
  const rawMatches: PiiMatch[] = [];
  let counter = 0;

  for (const spec of PATTERNS) {
    if (!enabledCategories.has(spec.category)) continue;
    spec.regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = spec.regex.exec(text)) !== null) {
      const value = m[0];
      if (spec.validate && !spec.validate(value)) continue;
      rawMatches.push({
        id: `${spec.category}-${counter++}`,
        category: spec.category,
        label: spec.label,
        value,
        start: m.index,
        end: m.index + value.length,
      });
    }
  }

  if (enabledCategories.has("custom") && customKeywords.length > 0) {
    const cleaned = customKeywords
      .map((k) => k.trim())
      .filter((k) => k.length >= 2);
    for (const kw of cleaned) {
      const re = new RegExp(escapeRegExp(kw), "gi");
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        rawMatches.push({
          id: `custom-${counter++}`,
          category: "custom",
          label: "CUSTOM",
          value: m[0],
          start: m.index,
          end: m.index + m[0].length,
        });
      }
    }
  }

  // Sort by start ascending, then longest match first
  rawMatches.sort((a, b) => a.start - b.start || b.end - a.end);

  // Deduplicate overlapping spans
  const deduped: PiiMatch[] = [];
  let lastEnd = -1;
  for (const match of rawMatches) {
    if (match.start >= lastEnd) {
      deduped.push(match);
      lastEnd = match.end;
    }
  }

  return deduped;
}

export function redactTextWithMatches(
  text: string,
  matches: PiiMatch[],
  style: "block" | "label" = "label"
): string {
  if (!matches.length) return text;
  const sorted = [...matches].sort((a, b) => b.start - a.start);
  let output = text;
  for (const m of sorted) {
    const replacement =
      style === "block"
        ? "█".repeat(Math.max(4, Math.min(m.value.length, 16)))
        : `[REDACTED:${m.label}]`;
    output = output.slice(0, m.start) + replacement + output.slice(m.end);
  }
  return output;
}
