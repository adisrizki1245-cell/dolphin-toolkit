import type { Metadata } from "next";
import { PasswordTool } from "@/components/tools/PasswordTool";

export const metadata: Metadata = {
  title: "Password generator",
  description:
    "Generator password kuat & passphrase dengan CSPRNG lokal serta pengukur entropi tanpa mengirim data ke server.",
};

export default function PasswordPage() {
  return <PasswordTool />;
}
