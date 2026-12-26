import type { Metadata } from "next";
import { Suspense } from "react";
import { NotesTool } from "@/components/tools/NotesTool";

export const metadata: Metadata = {
  title: "Notes",
  description:
    "Catatan cepat dengan pin ke beranda, filter tag, pencarian instan, ekspor JSON, dan ekspor langsung ke PDF.",
};

export default function NotesPage() {
  return (
    <Suspense>
      <NotesTool />
    </Suspense>
  );
}
