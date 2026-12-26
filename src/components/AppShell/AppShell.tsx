"use client";

import React from "react";
import Link from "next/link";
import { CloudUpload, Home, Pin, ShieldCheck, User } from "lucide-react";
import { TOOL_MAP, TOOLS, type ToolSlug } from "@/lib/tools-registry";
import { useToolkit } from "@/components/ToolkitProvider";
import { GlobalSearch } from "@/components/GlobalSearch/GlobalSearch";
import { DolphinMark, ToolIcon } from "@/components/ToolIcon";
import styles from "./AppShell.module.css";

export function AppShell({
  activeTool,
  children,
}: {
  activeTool: ToolSlug;
  children: React.ReactNode;
}) {
  const {
    user,
    openAuthModal,
    pendingGuestCount,
    mergeGuestData,
    dismissGuestMerge,
    pinnedTools,
    togglePinTool,
  } = useToolkit();

  const meta = TOOL_MAP[activeTool];
  const isPinned = pinnedTools.includes(activeTool);

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <Link href="/" className={styles.brandLink} aria-label="Kembali ke beranda Dolphin Toolkit">
          <DolphinMark size={30} />
          <span>Dolphin Toolkit</span>
        </Link>

        <div className={styles.searchWrap}>
          <GlobalSearch compact id={`search-${activeTool}`} />
        </div>

        <button
          id="header-account-btn"
          type="button"
          className={styles.accountBtn}
          onClick={() => openAuthModal("login")}
        >
          <span className={styles.accountAvatar}>
            {user ? (user.name || user.email).charAt(0).toUpperCase() : <User size={15} />}
          </span>
          <span>{user ? user.name || user.email.split("@")[0] : "Masuk"}</span>
        </button>
      </header>

      <nav className={styles.quickNav} aria-label="Navigasi cepat alat">
        <Link href="/" className={styles.navPill}>
          <Home size={15} strokeWidth={2.4} aria-hidden="true" />
          Beranda
        </Link>
        {TOOLS.map((tool) => (
          <Link
            key={tool.slug}
            href={tool.href}
            className={`${styles.navPill} ${tool.slug === activeTool ? styles.navPillActive : ""}`}
            aria-current={tool.slug === activeTool ? "page" : undefined}
          >
            <ToolIcon slug={tool.slug} size={15} strokeWidth={2.4} />
            {tool.shortLabel}
          </Link>
        ))}
      </nav>

      {user && pendingGuestCount > 0 && (
        <div className={styles.mergeBanner} role="region" aria-label="Sinkronisasi data lokal">
          <span className={styles.mergeText}>
            Ada {pendingGuestCount} data lokal dari Mode Tamu yang siap digabungkan ke akunmu.
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btnPrimary" onClick={mergeGuestData}>
              <CloudUpload size={15} />
              Gabungkan
            </button>
            <button type="button" className="btnGhost" onClick={dismissGuestMerge}>
              Tutup
            </button>
          </div>
        </div>
      )}

      <main className={styles.sheet}>
        <div className={styles.pageHeader}>
          <div className={styles.titleGroup}>
            <div className={styles.titleIcon}>
              <ToolIcon slug={activeTool} size={26} strokeWidth={2.3} />
            </div>
            <div>
              <h1 className={styles.pageTitle}>{meta.label}</h1>
              <p className={styles.pageSubtitle}>{meta.description}</p>
            </div>
          </div>

          <div className={styles.headerActions}>
            {meta.privacyNote && (
              <span className="privacyBadge">
                <ShieldCheck size={14} aria-hidden="true" />
                {meta.privacyNote}
              </span>
            )}
            <button
              id={`pin-tool-${activeTool}`}
              type="button"
              className={`${styles.pinBtn} ${isPinned ? styles.pinBtnActive : ""}`}
              onClick={() => togglePinTool(activeTool)}
            >
              <Pin size={14} strokeWidth={2.5} aria-hidden="true" />
              {isPinned ? "Disematkan" : "Sematkan"}
            </button>
          </div>
        </div>

        {children}
      </main>
    </div>
  );
}
