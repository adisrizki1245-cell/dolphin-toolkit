"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useToolkit } from "@/components/ToolkitProvider";
import styles from "./Toast.module.css";

export function ToastContainer() {
  const { toasts, dismissToast } = useToolkit();
  if (toasts.length === 0) return null;

  return (
    <div className={styles.container} role="status" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`${styles.toast} ${
            t.kind === "success"
              ? styles.success
              : t.kind === "error"
              ? styles.error
              : styles.info
          }`}
        >
          {t.kind === "success" ? (
            <CheckCircle2 size={18} aria-hidden="true" />
          ) : t.kind === "error" ? (
            <AlertCircle size={18} aria-hidden="true" />
          ) : (
            <Info size={18} aria-hidden="true" />
          )}
          <span>{t.message}</span>
          <button
            type="button"
            className={styles.close}
            onClick={() => dismissToast(t.id)}
            aria-label="Tutup notifikasi"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
