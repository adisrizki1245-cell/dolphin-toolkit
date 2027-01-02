export type ToolSlug =
  | "notes"
  | "qr"
  | "calculator"
  | "password"
  | "converter"
  | "pdf";

export type ToolCategory = "Produktif" | "Utilitas" | "Dokumen" | "Keamanan";

export interface ToolMeta {
  slug: ToolSlug;
  href: string;
  label: string;
  shortLabel: string;
  category: ToolCategory;
  description: string;
  keywords: string[];
  accentBg: string;
  accentFg: string;
  dotColor: string;
  privacyNote?: string;
}

export const TOOLS: ToolMeta[] = [
  {
    slug: "notes",
    href: "/notes",
    label: "Notes",
    shortLabel: "Notes",
    category: "Produktif",
    description: "Catatan cepat dengan pin, tag, pencarian instan, dan ekspor PDF.",
    keywords: [
      "notes",
      "catatan",
      "memo",
      "tulis",
      "pin",
      "tag",
      "checklist",
      "ekspor pdf",
      "export",
      "simpan",
    ],
    accentBg: "rgba(59, 130, 246, 0.16)",
    accentFg: "#60a5fa",
    dotColor: "#3b82f6",
  },
  {
    slug: "pdf",
    href: "/pdf",
    label: "PDF converter",
    shortLabel: "PDF",
    category: "Dokumen",
    description: "Gambar ke PDF, PDF ke gambar (ZIP), teks ke PDF, gabung, pisah, & putar.",
    keywords: [
      "pdf",
      "pdf converter",
      "konversi pdf",
      "gambar ke pdf",
      "image to pdf",
      "jpg to pdf",
      "png to pdf",
      "pdf to image",
      "pdf ke gambar",
      "merge",
      "gabung",
      "split",
      "pisah",
      "ekstrak",
      "rotate",
      "putar",
      "zip",
      "dokumen",
    ],
    accentBg: "rgba(14, 165, 233, 0.16)",
    accentFg: "#38bdf8",
    dotColor: "#0ea5e9",
    privacyNote: "100% lokal tanpa upload server",
  },
  {
    slug: "calculator",
    href: "/calculator",
    label: "Calculator",
    shortLabel: "Calculator",
    category: "Utilitas",
    description: "Kalkulator standar, ilmiah, serta hitung diskon & persentase.",
    keywords: [
      "calculator",
      "kalkulator",
      "hitung",
      "math",
      "matematika",
      "ilmiah",
      "scientific",
      "persen",
      "diskon",
      "sin",
      "cos",
      "tan",
    ],
    accentBg: "rgba(99, 102, 241, 0.16)",
    accentFg: "#818cf8",
    dotColor: "#6366f1",
  },
  {
    slug: "converter",
    href: "/converter",
    label: "Converter",
    shortLabel: "Converter",
    category: "Utilitas",
    description: "Konversi satuan, mata uang, zona waktu, teks, Base64, dan JSON.",
    keywords: [
      "converter",
      "konverter",
      "convert",
      "satuan",
      "panjang",
      "berat",
      "suhu",
      "volume",
      "data",
      "kecepatan",
      "mata uang",
      "kurs",
      "idr",
      "usd",
      "waktu",
      "zona waktu",
      "wib",
      "base64",
      "json",
      "case",
      "teks",
    ],
    accentBg: "rgba(6, 182, 212, 0.16)",
    accentFg: "#22d3ee",
    dotColor: "#06b6d4",
  },
  {
    slug: "qr",
    href: "/qr",
    label: "QR code generator",
    shortLabel: "QR Code",
    category: "Dokumen",
    description: "Buat QR Code dari tautan, teks, Wi-Fi, email, atau WhatsApp (PNG/SVG).",
    keywords: [
      "qr",
      "qr code",
      "barcode",
      "scan",
      "wifi",
      "whatsapp",
      "link",
      "url",
      "png",
      "svg",
      "download",
    ],
    accentBg: "rgba(59, 130, 246, 0.16)",
    accentFg: "#93c5fd",
    dotColor: "#60a5fa",
    privacyNote: "Diproses 100% di browser",
  },
  {
    slug: "password",
    href: "/password",
    label: "Password generator",
    shortLabel: "Password",
    category: "Keamanan",
    description: "Buat password kuat, passphrase, dan cek entropi secara lokal.",
    keywords: [
      "password",
      "kata sandi",
      "sandi",
      "passphrase",
      "acak",
      "random",
      "generator",
      "aman",
      "security",
      "entropi",
      "kekuatan",
    ],
    accentBg: "rgba(16, 185, 129, 0.14)",
    accentFg: "#34d399",
    dotColor: "#10b981",
    privacyNote: "Tidak pernah dikirim ke server",
  },
];

export const TOOL_MAP: Record<ToolSlug, ToolMeta> = TOOLS.reduce(
  (acc, tool) => {
    acc[tool.slug] = tool;
    return acc;
  },
  {} as Record<ToolSlug, ToolMeta>
);

export interface QuickAction {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  toolSlug: ToolSlug;
  keywords: string[];
}

export const QUICK_ACTIONS: QuickAction[] = [
  {
    id: "qa-pdf-img",
    title: "Ubah Gambar ke PDF",
    subtitle: "Gabungkan PNG/JPG/WebP menjadi satu file PDF",
    href: "/pdf?tab=img-to-pdf",
    toolSlug: "pdf",
    keywords: ["gambar ke pdf", "jpg ke pdf", "png ke pdf", "foto ke pdf", "img"],
  },
  {
    id: "qa-pdf-to-img",
    title: "Ekstrak Halaman PDF ke Gambar",
    subtitle: "Simpan sebagai PNG/JPG atau unduh sekaligus dalam ZIP",
    href: "/pdf?tab=pdf-to-img",
    toolSlug: "pdf",
    keywords: ["pdf ke gambar", "pdf to png", "pdf to jpg", "ekstrak gambar"],
  },
  {
    id: "qa-pdf-merge",
    title: "Gabung Beberapa File PDF",
    subtitle: "Urutkan dan satukan PDF langsung di browser",
    href: "/pdf?tab=merge",
    toolSlug: "pdf",
    keywords: ["gabung pdf", "merge pdf", "satukan pdf"],
  },
  {
    id: "qa-pdf-split",
    title: "Pisah / Ekstrak Halaman PDF",
    subtitle: "Ambil rentang halaman tertentu misalnya 1-3, 5",
    href: "/pdf?tab=split",
    toolSlug: "pdf",
    keywords: ["pisah pdf", "split pdf", "potong pdf", "halaman"],
  },
  {
    id: "qa-qr-wifi",
    title: "Buat QR Code Wi-Fi",
    subtitle: "Bagikan koneksi Wi-Fi tanpa perlu ketik password",
    href: "/qr?type=wifi",
    toolSlug: "qr",
    keywords: ["wifi qr", "qr wifi", "hotspot"],
  },
  {
    id: "qa-calc-discount",
    title: "Hitung Diskon & Persentase",
    subtitle: "Cari harga akhir, potongan, atau kenaikan persen",
    href: "/calculator?mode=percent",
    toolSlug: "calculator",
    keywords: ["diskon", "persen", "potongan harga", "percentage"],
  },
  {
    id: "qa-conv-currency",
    title: "Konversi Mata Uang",
    subtitle: "Cek kurs IDR, USD, EUR, JPY, SGD, dan lainnya",
    href: "/converter?tab=currency",
    toolSlug: "converter",
    keywords: ["kurs", "rupiah", "dolar", "dollar", "usd", "idr", "mata uang"],
  },
  {
    id: "qa-conv-json",
    title: "Format & Validasi JSON / Base64",
    subtitle: "Rapikan JSON, ubah case teks, encode/decode Base64",
    href: "/converter?tab=text",
    toolSlug: "converter",
    keywords: ["json", "format json", "base64", "url encode", "camelcase", "uppercase"],
  },
];
