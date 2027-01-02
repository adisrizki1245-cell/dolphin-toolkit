"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  CloudUpload,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { TOOL_MAP, TOOLS, type ToolSlug } from "@/lib/tools-registry";
import { useToolkit } from "@/components/ToolkitProvider";
import { GlobalSearch } from "@/components/GlobalSearch/GlobalSearch";
import { DolphinMark, ToolIcon } from "@/components/ToolIcon";
import styles from "./AppShell.module.css";

export type ShellView = ToolSlug | "dashboard";

export function AppShell({
  activeTool,
  children,
}: {
  activeTool: ShellView;
  children: React.ReactNode;
}) {
  const {
    user,
    openAuthModal,
    pendingGuestCount,
    mergeGuestData,
    dismissGuestMerge,
    notes,
    pinnedTools,
    togglePinTool,
  } = useToolkit();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDashboard = activeTool === "dashboard";
  const meta = !isDashboard ? TOOL_MAP[activeTool] : null;
  const isPinned = meta ? pinnedTools.includes(meta.slug) : false;

  const pinnedNotes = notes.filter((n) => n.pinned).slice(0, 4);
  const pinnedToolItems = pinnedTools.map((slug) => TOOL_MAP[slug]).filter(Boolean);

  const pageTitle = isDashboard ? "Dashboard" : meta!.label;

  return (
    <div className={styles.outer}>
      <div className={`${styles.frame} ${collapsed ? styles.frameCollapsed : ""}`}>
        {mobileOpen && (
          <div
            className={styles.drawerBackdrop}
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ""}`}
          aria-label="Navigasi Dolphin Toolkit"
        >
          <div className={styles.brandRow}>
            <Link
              href="/"
              className={styles.brandLink}
              onClick={() => setMobileOpen(false)}
              title="Dolphin Toolkit"
            >
              <DolphinMark size={30} />
              <span className={styles.brandText}>Dolphin Toolkit</span>
            </Link>
            <button
              type="button"
              className={styles.collapseBtn}
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
              title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
            {mobileOpen && (
              <button
                type="button"
                className={styles.iconCircleBtn}
                style={{ width: 30, height: 30 }}
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup menu"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <nav className={styles.navGroup} aria-label="Halaman utama">
            <div className={styles.groupTitle}>Pages</div>
            <Link
              href="/"
              className={`${styles.navItem} ${isDashboard ? styles.navItemActive : ""}`}
              aria-current={isDashboard ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
              title="Dashboard"
            >
              <span className={styles.navIcon}>
                <LayoutDashboard size={18} strokeWidth={2.2} aria-hidden="true" />
              </span>
              <span className={styles.navLabel}>Dashboard</span>
            </Link>

            {TOOLS.map((tool) => {
              const active = tool.slug === activeTool;
              return (
                <Link
                  key={tool.slug}
                  href={tool.href}
                  className={`${styles.navItem} ${active ? styles.navItemActive : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  title={tool.label}
                >
                  <span className={styles.navIcon}>
                    <ToolIcon slug={tool.slug} size={18} strokeWidth={2.2} />
                  </span>
                  <span className={styles.navLabel}>{tool.shortLabel}</span>
                  {tool.slug === "notes" && notes.length > 0 && (
                    <span className={styles.navBadge}>{notes.length}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className={styles.navGroup} aria-label="Konten tersemat">
            <div className={styles.groupTitle}>Pinned</div>
            {pinnedToolItems.length === 0 && pinnedNotes.length === 0 ? (
              <p className={styles.pinnedEmptyText}>
                Belum ada item disematkan. Klik ikon pin pada alat atau catatan.
              </p>
            ) : (
              <>
                {pinnedToolItems.map((tool) => (
                  <Link
                    key={`pin-t-${tool.slug}`}
                    href={tool.href}
                    className={styles.navItem}
                    onClick={() => setMobileOpen(false)}
                    title={tool.label}
                  >
                    <span
                      className={styles.pinDot}
                      style={{ background: tool.dotColor }}
                      aria-hidden="true"
                    />
                    <span className={styles.navLabel}>{tool.shortLabel}</span>
                  </Link>
                ))}
                {pinnedNotes.map((note) => (
                  <Link
                    key={`pin-n-${note.id}`}
                    href={`/notes?id=${encodeURIComponent(note.id)}`}
                    className={styles.navItem}
                    onClick={() => setMobileOpen(false)}
                    title={note.title || "Catatan tanpa judul"}
                  >
                    <span
                      className={styles.pinDot}
                      style={{ background: "#38bdf8" }}
                      aria-hidden="true"
                    />
                    <span className={styles.navLabel}>
                      {note.title || "Catatan tanpa judul"}
                    </span>
                  </Link>
                ))}
              </>
            )}
          </div>

          <div className={styles.sidebarFooter}>
            <div className={styles.syncCard}>
              <p className={styles.syncCardText}>
                {user
                  ? `Tersinkron sebagai ${user.name || user.email.split("@")[0]}. Semua catatan & preset aman di cloud.`
                  : "Mode Tamu aktif di browser ini. Masuk untuk menyinkronkan catatan antar perangkat."}
              </p>
              <button
                id="sidebar-account-btn"
                type="button"
                className={styles.syncCardBtn}
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal("login");
                }}
              >
                <Sparkles size={14} aria-hidden="true" />
                <span>{user ? "Kelola Akun" : "Masuk / Daftar"}</span>
              </button>
            </div>
          </div>
        </aside>

        <div className={styles.mainCol}>
          <header className={styles.topbar}>
            <div className={styles.topbarLeft}>
              <button
                type="button"
                className={styles.mobileMenuBtn}
                onClick={() => setMobileOpen(true)}
                aria-label="Buka navigasi"
              >
                <Menu size={19} />
              </button>
              <h1 className={styles.pageTitle}>{pageTitle}</h1>
            </div>

            <div className={styles.topbarRight}>
              <div className={styles.searchWrap}>
                <GlobalSearch compact id={`search-${activeTool}`} />
              </div>

              <button
                id="header-account-btn"
                type="button"
                className={styles.accountPillBtn}
                onClick={() => openAuthModal("login")}
                aria-label={user ? `Akun ${user.name || user.email}` : "Masuk atau daftar akun"}
              >
                <span className={styles.accountAvatar}>
                  {user ? (
                    (user.name || user.email).charAt(0).toUpperCase()
                  ) : (
                    <User size={14} aria-hidden="true" />
                  )}
                </span>
                <span>{user ? user.name || user.email.split("@")[0] : "Mode Tamu"}</span>
                <ChevronDown size={14} color="#8b9bb4" aria-hidden="true" />
              </button>
            </div>
          </header>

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

          <main className={styles.content}>
            {meta && (
              <div className={styles.toolHeaderBar}>
                <p className={styles.toolSubtitle}>{meta.description}</p>
                <div className={styles.headerActions}>
                  {meta.privacyNote && (
                    <span className="privacyBadge">
                      <ShieldCheck size={14} aria-hidden="true" />
                      {meta.privacyNote}
                    </span>
                  )}
                  <button
                    id={`pin-tool-${meta.slug}`}
                    type="button"
                    className={`${styles.pinBtn} ${isPinned ? styles.pinBtnActive : ""}`}
                    onClick={() => togglePinTool(meta.slug)}
                  >
                    <Pin size={14} strokeWidth={2.4} aria-hidden="true" />
                    {isPinned ? "Disematkan" : "Sematkan"}
                  </button>
                </div>
              </div>
            )}

            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
