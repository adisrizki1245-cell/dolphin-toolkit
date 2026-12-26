import type { Metadata } from "next";
import { Suspense } from "react";
import { PdfTool } from "@/components/tools/PdfTool";

export const metadata: Metadata = {
  title: "PDF converter",
  description:
    "Gambar ke PDF, PDF ke gambar (ZIP), teks ke PDF, gabung, pisah, dan putar halaman PDF 100% lokal di browser tanpa upload server.",
};

export default function PdfPage() {
  return (
    <Suspense>
      <PdfTool />
    </Suspense>
  );
}
