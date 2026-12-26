import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";
import "./globals.css";
import { ToolkitProvider } from "@/components/ToolkitProvider";
import { AuthModal } from "@/components/AuthModal/AuthModal";
import { ToastContainer } from "@/components/Toast/Toast";

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-open-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Dolphin Toolkit — Alat Utilitas Harian Serbaguna",
    template: "%s · Dolphin Toolkit",
  },
  description:
    "Semua alat utilitas harian dalam satu tempat: Notes, Calculator, Converter, QR Code Generator, Password Generator, dan PDF Converter. Langsung pakai tanpa login atau sinkronkan dengan akun.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={openSans.variable}>
      <body>
        <ToolkitProvider>
          {children}
          <AuthModal />
          <ToastContainer />
        </ToolkitProvider>
      </body>
    </html>
  );
}
