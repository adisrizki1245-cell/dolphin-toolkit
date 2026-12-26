export type UnitCategory =
  | "length"
  | "weight"
  | "temperature"
  | "volume"
  | "data"
  | "speed";

export interface UnitOption {
  code: string;
  label: string;
  toBase?: number; // linear factor relative to category base unit
}

export const UNIT_CATEGORIES: Record<
  UnitCategory,
  { label: string; base: string; units: UnitOption[] }
> = {
  length: {
    label: "Panjang",
    base: "m",
    units: [
      { code: "mm", label: "Milimeter (mm)", toBase: 0.001 },
      { code: "cm", label: "Sentimeter (cm)", toBase: 0.01 },
      { code: "m", label: "Meter (m)", toBase: 1 },
      { code: "km", label: "Kilometer (km)", toBase: 1000 },
      { code: "in", label: "Inci (in)", toBase: 0.0254 },
      { code: "ft", label: "Kaki (ft)", toBase: 0.3048 },
      { code: "yd", label: "Yard (yd)", toBase: 0.9144 },
      { code: "mi", label: "Mil (mi)", toBase: 1609.344 },
    ],
  },
  weight: {
    label: "Berat / Massa",
    base: "kg",
    units: [
      { code: "mg", label: "Miligram (mg)", toBase: 0.000001 },
      { code: "g", label: "Gram (g)", toBase: 0.001 },
      { code: "ons", label: "Ons (ID · 100g)", toBase: 0.1 },
      { code: "kg", label: "Kilogram (kg)", toBase: 1 },
      { code: "ton", label: "Ton Metrik (t)", toBase: 1000 },
      { code: "oz", label: "Ounce (oz)", toBase: 0.028349523125 },
      { code: "lb", label: "Pound (lb)", toBase: 0.45359237 },
    ],
  },
  temperature: {
    label: "Suhu",
    base: "C",
    units: [
      { code: "C", label: "Celsius (°C)" },
      { code: "F", label: "Fahrenheit (°F)" },
      { code: "K", label: "Kelvin (K)" },
      { code: "R", label: "Réaumur (°Re)" },
    ],
  },
  volume: {
    label: "Volume",
    base: "L",
    units: [
      { code: "mL", label: "Mililiter (mL)", toBase: 0.001 },
      { code: "L", label: "Liter (L)", toBase: 1 },
      { code: "m3", label: "Meter kubik (m³)", toBase: 1000 },
      { code: "tsp", label: "Sendok teh (tsp)", toBase: 0.00492892 },
      { code: "tbsp", label: "Sendok makan (tbsp)", toBase: 0.0147868 },
      { code: "cup", label: "Cangkir (US cup)", toBase: 0.236588 },
      { code: "gal", label: "Galon (US gal)", toBase: 3.78541 },
    ],
  },
  data: {
    label: "Penyimpanan Data",
    base: "B",
    units: [
      { code: "bit", label: "Bit (b)", toBase: 0.125 },
      { code: "B", label: "Byte (B)", toBase: 1 },
      { code: "KB", label: "Kilobyte (KB · 1000)", toBase: 1e3 },
      { code: "MB", label: "Megabyte (MB · 1000)", toBase: 1e6 },
      { code: "GB", label: "Gigabyte (GB · 1000)", toBase: 1e9 },
      { code: "TB", label: "Terabyte (TB · 1000)", toBase: 1e12 },
      { code: "KiB", label: "Kibibyte (KiB · 1024)", toBase: 1024 },
      { code: "MiB", label: "Mebibyte (MiB · 1024)", toBase: 1024 ** 2 },
      { code: "GiB", label: "Gibibyte (GiB · 1024)", toBase: 1024 ** 3 },
    ],
  },
  speed: {
    label: "Kecepatan",
    base: "m/s",
    units: [
      { code: "m/s", label: "Meter/detik (m/s)", toBase: 1 },
      { code: "km/h", label: "Kilometer/jam (km/jam)", toBase: 1 / 3.6 },
      { code: "mph", label: "Mil/jam (mph)", toBase: 0.44704 },
      { code: "kn", label: "Knot (kn)", toBase: 0.514444 },
    ],
  },
};

export function convertUnit(
  value: number,
  category: UnitCategory,
  fromCode: string,
  toCode: string
): number {
  if (!Number.isFinite(value)) throw new Error("Masukkan angka yang valid");
  if (fromCode === toCode) return value;

  if (category === "temperature") {
    let celsius: number;
    switch (fromCode) {
      case "C":
        celsius = value;
        break;
      case "F":
        celsius = ((value - 32) * 5) / 9;
        break;
      case "K":
        celsius = value - 273.15;
        break;
      case "R":
        celsius = value * 1.25;
        break;
      default:
        throw new Error("Satuan suhu tidak dikenal");
    }

    switch (toCode) {
      case "C":
        return celsius;
      case "F":
        return (celsius * 9) / 5 + 32;
      case "K":
        return celsius + 273.15;
      case "R":
        return celsius * 0.8;
      default:
        throw new Error("Satuan suhu tujuan tidak dikenal");
    }
  }

  const units = UNIT_CATEGORIES[category].units;
  const from = units.find((u) => u.code === fromCode);
  const to = units.find((u) => u.code === toCode);
  if (!from?.toBase || !to?.toBase) throw new Error("Satuan tidak dikenal");

  const baseValue = value * from.toBase;
  return baseValue / to.toBase;
}

export function formatConvertedNumber(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1e12 || abs < 1e-6) {
    return n.toExponential(6).replace(/\.?0+e/, "e");
  }
  return String(Number(n.toPrecision(10)));
}

export const POPULAR_CURRENCIES = [
  { code: "IDR", label: "Rupiah Indonesia (IDR)", symbol: "Rp" },
  { code: "USD", label: "Dolar AS (USD)", symbol: "$" },
  { code: "EUR", label: "Euro (EUR)", symbol: "€" },
  { code: "SGD", label: "Dolar Singapura (SGD)", symbol: "S$" },
  { code: "MYR", label: "Ringgit Malaysia (MYR)", symbol: "RM" },
  { code: "JPY", label: "Yen Jepang (JPY)", symbol: "¥" },
  { code: "GBP", label: "Pound Inggris (GBP)", symbol: "£" },
  { code: "AUD", label: "Dolar Australia (AUD)", symbol: "A$" },
  { code: "KRW", label: "Won Korea (KRW)", symbol: "₩" },
  { code: "CNY", label: "Yuan Tiongkok (CNY)", symbol: "¥" },
  { code: "SAR", label: "Riyal Saudi (SAR)", symbol: "SAR" },
  { code: "THB", label: "Baht Thailand (THB)", symbol: "฿" },
];

export const FALLBACK_RATES_USD: Record<string, number> = {
  USD: 1,
  IDR: 16200,
  EUR: 0.92,
  SGD: 1.34,
  MYR: 4.45,
  JPY: 152,
  GBP: 0.79,
  AUD: 1.54,
  KRW: 1380,
  CNY: 7.25,
  SAR: 3.75,
  THB: 34.5,
};

export const POPULAR_TIMEZONES = [
  { id: "Asia/Jakarta", label: "WIB — Jakarta (UTC+7)" },
  { id: "Asia/Makassar", label: "WITA — Makassar / Bali (UTC+8)" },
  { id: "Asia/Jayapura", label: "WIT — Jayapura (UTC+9)" },
  { id: "Asia/Singapore", label: "Singapura (SGT)" },
  { id: "Asia/Tokyo", label: "Tokyo (JST)" },
  { id: "Asia/Seoul", label: "Seoul (KST)" },
  { id: "Asia/Riyadh", label: "Riyadh / Makkah (AST)" },
  { id: "Europe/London", label: "London (GMT/BST)" },
  { id: "Europe/Paris", label: "Paris / Berlin (CET)" },
  { id: "America/New_York", label: "New York (EST/EDT)" },
  { id: "America/Los_Angeles", label: "Los Angeles (PST/PDT)" },
  { id: "Australia/Sydney", label: "Sydney (AEST)" },
  { id: "UTC", label: "UTC" },
];

// Text & Developer transformations
export type TextTransformKind =
  | "upper"
  | "lower"
  | "title"
  | "sentence"
  | "camel"
  | "snake"
  | "kebab"
  | "base64-encode"
  | "base64-decode"
  | "url-encode"
  | "url-decode"
  | "json-pretty"
  | "json-minify";

function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_\-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64.trim());
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function transformText(input: string, kind: TextTransformKind): string {
  switch (kind) {
    case "upper":
      return input.toUpperCase();
    case "lower":
      return input.toLowerCase();
    case "title":
      return input.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
    case "sentence":
      return input
        .toLowerCase()
        .replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, (m) => m.toUpperCase());
    case "camel": {
      const words = splitWords(input);
      return words
        .map((w, idx) =>
          idx === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
        )
        .join("");
    }
    case "snake":
      return splitWords(input).map((w) => w.toLowerCase()).join("_");
    case "kebab":
      return splitWords(input).map((w) => w.toLowerCase()).join("-");
    case "base64-encode":
      return utf8ToBase64(input);
    case "base64-decode":
      try {
        return base64ToUtf8(input);
      } catch {
        throw new Error("String Base64 tidak valid");
      }
    case "url-encode":
      return encodeURIComponent(input);
    case "url-decode":
      try {
        return decodeURIComponent(input);
      } catch {
        throw new Error("URL encoding tidak valid");
      }
    case "json-pretty": {
      try {
        return JSON.stringify(JSON.parse(input), null, 2);
      } catch (e) {
        throw new Error(`JSON tidak valid: ${e instanceof Error ? e.message : "format salah"}`);
      }
    }
    case "json-minify": {
      try {
        return JSON.stringify(JSON.parse(input));
      } catch (e) {
        throw new Error(`JSON tidak valid: ${e instanceof Error ? e.message : "format salah"}`);
      }
    }
  }
}

export function getTextStats(text: string) {
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, "").length;
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const lines = text ? text.split(/\r?\n/).length : 0;
  const readMinutes = Math.max(words > 0 ? 1 : 0, Math.ceil(words / 200));
  return { chars, charsNoSpaces, words, lines, readMinutes };
}
