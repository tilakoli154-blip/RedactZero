export const FREE_MAX_PAGES = 3;

export interface LicenseState {
  isPro: boolean;
  licenseKey: string | null;
  planName: string;
  activatedAt: string | null;
}

export interface KeywordPreset {
  id: string;
  name: string;
  keywords: string[];
}

const LICENSE_STORAGE_KEY = "redactzero_license_v1";
const PRESETS_STORAGE_KEY = "redactzero_presets_v1";

export const DEFAULT_FREE_LICENSE: LicenseState = {
  isPro: false,
  licenseKey: null,
  planName: "Free",
  activatedAt: null,
};

export function loadStoredLicense(): LicenseState {
  if (typeof window === "undefined") return DEFAULT_FREE_LICENSE;
  try {
    const raw = window.localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!raw) return DEFAULT_FREE_LICENSE;
    const parsed = JSON.parse(raw) as Partial<LicenseState>;
    if (parsed.isPro && parsed.licenseKey) {
      return {
        isPro: true,
        licenseKey: parsed.licenseKey,
        planName: parsed.planName || "Pro",
        activatedAt: parsed.activatedAt || null,
      };
    }
    return DEFAULT_FREE_LICENSE;
  } catch {
    return DEFAULT_FREE_LICENSE;
  }
}

export function saveStoredLicense(state: LicenseState): void {
  if (typeof window === "undefined") return;
  if (!state.isPro) {
    window.localStorage.removeItem(LICENSE_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(state));
}

export function loadSavedPresets(): KeywordPreset[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePresets(presets: KeywordPreset[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
}

export interface ValidateLicenseResult {
  valid: boolean;
  planName?: string;
  error?: string;
}

export async function validateLicenseKey(
  licenseKey: string
): Promise<ValidateLicenseResult> {
  const res = await fetch("/api/license/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ licenseKey: licenseKey.trim() }),
  });
  const data = (await res.json()) as ValidateLicenseResult;
  return data;
}
