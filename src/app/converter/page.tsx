import type { Metadata } from "next";
import { Suspense } from "react";
import { ConverterTool } from "@/components/tools/ConverterTool";

export const metadata: Metadata = {
  title: "Converter",
  description:
    "Konversi satuan, mata uang, zona waktu, serta transformasi teks (case, Base64, URL encode, dan formatter JSON).",
};

export default function ConverterPage() {
  return (
    <Suspense>
      <ConverterTool />
    </Suspense>
  );
}
