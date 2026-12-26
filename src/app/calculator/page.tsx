import type { Metadata } from "next";
import { Suspense } from "react";
import { CalculatorTool } from "@/components/tools/CalculatorTool";

export const metadata: Metadata = {
  title: "Calculator",
  description:
    "Kalkulator standar, ilmiah (sin, cos, tan, log, sqrt), dan kalkulator diskon & persentase lengkap dengan riwayat.",
};

export default function CalculatorPage() {
  return (
    <Suspense>
      <CalculatorTool />
    </Suspense>
  );
}
