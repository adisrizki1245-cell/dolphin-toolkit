"use client";

import React from "react";
import {
  Calculator,
  FileText,
  KeyRound,
  NotebookPen,
  QrCode,
  Repeat2,
} from "lucide-react";
import type { ToolSlug } from "@/lib/tools-registry";

export function ToolIcon({
  slug,
  size = 24,
  strokeWidth = 2.2,
}: {
  slug: ToolSlug;
  size?: number;
  strokeWidth?: number;
}) {
  switch (slug) {
    case "notes":
      return <NotebookPen size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "qr":
      return <QrCode size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "calculator":
      return <Calculator size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "password":
      return <KeyRound size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "converter":
      return <Repeat2 size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "pdf":
      return <FileText size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
  }
}

export function DolphinMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dolphinBadgeGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#dolphinBadgeGrad)" />
      <path
        d="M16 40c2-11 11-20 22-21 5-.5 9 1 11 4-2.5.3-5.2 1.2-7.5 3 2.7 1.3 4.5 3.6 5 6.4-4-1.3-7.6-.8-11 1.4-3.7 2.4-7.2 6.8-13.5 8.5-2.6.7-5.2.7-6-2.3Z"
        fill="#ffffff"
      />
      <path
        d="M29 19.5c1.6-3.2 4.6-4.8 7.5-4.5-1.2 2.2-1.2 4.2-.8 5.5"
        fill="#ffffff"
      />
      <circle cx="39.5" cy="25.5" r="2" fill="#0c1a3a" />
    </svg>
  );
}
