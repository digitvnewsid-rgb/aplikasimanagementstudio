// ===== Central Brand Configuration =====
// Defaults — can be overridden from Settings page via localStorage

const SETTINGS_KEY = "opskantor.company.v1";

export interface CompanySettings {
  companyFull: string;
  companyShort: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  bankName: string;
  bankAccount: string;
  bankNumber: string;
  logoBase64: string; // user-uploaded logo as data:image/…;base64,…
}

const DEFAULTS: CompanySettings = {
  companyFull: "PT. Digi Kreasi Nusantara",
  companyShort: "DIGI Studio",
  tagline: "Transformasi Visual Digital",
  address: "",
  phone: "",
  email: "",
  website: "",
  bankName: "Mandiri",
  bankAccount: "PT Digi Kreasi Interansional",
  bankNumber: "1640007732011",
  logoBase64: "",
};

export function getCompanySettings(): CompanySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {}
  return { ...DEFAULTS };
}

export function saveCompanySettings(s: CompanySettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

// Convenience read-only object for quick access
export const BRAND = {
  get settings() { return getCompanySettings(); },
  companyFull: DEFAULTS.companyFull,
  companyShort: DEFAULTS.companyShort,
  tagline: DEFAULTS.tagline,
  logoUrl: "/logo-digi.png", // fallback static
  primary: [41, 171, 226] as const,
  secondary: [255, 199, 0] as const,
  dark: [15, 23, 42] as const,
  soft: [232, 247, 253] as const,
};

// Get logo base64 — prefer user-uploaded, fallback to static file
export async function getLogoBase64(): Promise<string | null> {
  const s = getCompanySettings();
  if (s.logoBase64) return s.logoBase64;
  // fallback: fetch static file
  try {
    const res = await fetch(BRAND.logoUrl);
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch { return null; }
}
