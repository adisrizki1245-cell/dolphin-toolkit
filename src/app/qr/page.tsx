import type { Metadata } from "next";
import { Suspense } from "react";
import { QrTool } from "@/components/tools/QrTool";

export const metadata: Metadata = {
  title: "QR code generator",
  description:
    "Buat QR Code untuk tautan, teks, Wi-Fi, email, atau WhatsApp. Kustom warna, cek kontras, dan unduh PNG/SVG secara lokal.",
};

export default function QrPage() {
  return (
    <Suspense>
      <QrTool />
    </Suspense>
  );
}
