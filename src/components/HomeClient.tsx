"use client";

import React from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, NotebookPen, Pin, ShieldCheck, User } from "lucide-react";
import { TOOL_MAP, TOOLS } from "@/lib/tools-registry";
import { useToolkit } from "@/components/ToolkitProvider";
import { GlobalSearch } from "@/components/GlobalSearch/GlobalSearch";
import { DolphinMark, ToolIcon } from "@/components/ToolIcon";
import styles from "@/app/page.module.css";

export function HomeClient() {
  const { user, openAuthModal, notes, pinnedTools, togglePinTool } = useToolkit();

  const pinnedNotes = notes.filter((n) => n.pinned).slice(0, 6);
  const pinnedToolItems = pinnedTools
    .map((slug) => TOOL_MAP[slug])
    .filter(Boolean);
  const hasPinnedContent = pinnedNotes.length > 0 || pinnedToolItems.length > 0;

  const scrollToWorkspace = () => {
    document.getElementById("workspace")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className={styles.page}>
      <header className={styles.heroTopBar}>
        <button
          id="hero-profile-btn"
          type="button"
          className={styles.profileCircleBtn}
          onClick={() => openAuthModal("login")}
          aria-label={user ? `Akun ${user.name || user.email}` : "Masuk atau daftar akun"}
          title={user ? user.name || user.email : "Masuk / Daftar (opsional)"}
        >
          {user ? (
            (user.name || user.email).charAt(0).toUpperCase()
          ) : (
            <User size={28} strokeWidth={2.2} aria-hidden="true" />
          )}
        </button>

        <GlobalSearch id="hero-search-input" />
      </header>

      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.brandBadge}>
          <DolphinMark size={46} />
        </div>
        <h1 id="hero-title" className={styles.heroTitle}>
          Dolphin Toolkit
        </h1>
        <p className={styles.heroSubtitle}>
          Semua alat utilitas harian penting dalam satu tempat — langsung pakai tanpa wajib login.
        </p>
        <button
          id="hero-get-started-btn"
          type="button"
          className={styles.getStartedBtn}
          onClick={scrollToWorkspace}
        >
          <span>Get started</span>
          <ArrowDown size={20} strokeWidth={2.8} aria-hidden="true" />
        </button>
      </section>

      <main id="workspace" className={styles.workspaceSheet} aria-label="Ruang kerja Dolphin Toolkit">
        {/* Left Sidebar Panel: Account pill + Pinned Content */}
        <aside className={styles.sidebarPanel} aria-label="Akun dan konten tersemat">
          <button
            id="sidebar-account-btn"
            type="button"
            className={styles.accountPill}
            onClick={() => openAuthModal("login")}
          >
            <span className={styles.accountPillAvatar}>
              {user ? (
                (user.name || user.email).charAt(0).toUpperCase()
              ) : (
                <User size={20} strokeWidth={2.4} aria-hidden="true" />
              )}
            </span>
            <span className={styles.accountPillText}>
              <div className={styles.accountPillName}>
                {user ? user.name || user.email.split("@")[0] : "Mode Tamu · Masuk"}
              </div>
              <div className={styles.accountPillStatus}>
                {user ? "Tersinkron cloud" : "Tersimpan di browser ini"}
              </div>
            </span>
          </button>

          <div className={styles.pinnedSection}>
            <div className={styles.pinnedHeader}>
              <Pin size={18} strokeWidth={2.6} aria-hidden="true" />
              <span>Pinned content</span>
            </div>

            {hasPinnedContent ? (
              <div className={styles.pinnedList}>
                {pinnedToolItems.map((tool) => (
                  <Link
                    key={`pin-tool-${tool.slug}`}
                    href={tool.href}
                    className={styles.pinnedItem}
                  >
                    <ToolIcon slug={tool.slug} size={17} strokeWidth={2.4} />
                    <span className={styles.pinnedItemTitle}>{tool.label}</span>
                    <span className={styles.pinnedItemMeta}>Alat</span>
                  </Link>
                ))}

                {pinnedNotes.map((note) => (
                  <Link
                    key={`pin-note-${note.id}`}
                    href={`/notes?id=${encodeURIComponent(note.id)}`}
                    className={styles.pinnedItem}
                  >
                    <NotebookPen size={17} strokeWidth={2.4} aria-hidden="true" />
                    <span className={styles.pinnedItemTitle}>
                      {note.title || "Catatan tanpa judul"}
                    </span>
                    <span className={styles.pinnedItemMeta}>Note</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className={styles.pinnedEmpty}>
                Belum ada yang disematkan. Klik ikon pin pada kartu alat atau sematkan catatan
                pentingmu agar selalu mudah dijangkau di sini.
                <br />
                <Link href="/notes" className={styles.pinnedEmptyLink}>
                  Buat catatan pertama <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </div>
        </aside>

        {/* Right Tools Panel: 2x3 Grid matching Image 2 */}
        <section className={styles.toolsPanel} aria-label="Daftar alat utilitas">
          <div className={styles.toolsGrid}>
            {TOOLS.map((tool) => {
              const isPinned = pinnedTools.includes(tool.slug);
              return (
                <div key={tool.slug} style={{ position: "relative" }}>
                  <Link
                    id={`tool-card-${tool.slug}`}
                    href={tool.href}
                    className={styles.toolCard}
                  >
                    <span
                      className={styles.toolIconWrap}
                      style={{ background: tool.accentBg, color: tool.accentFg }}
                    >
                      <ToolIcon slug={tool.slug} size={30} strokeWidth={2.35} />
                    </span>
                    <div className={styles.toolText}>
                      <h2 className={styles.toolTitle}>{tool.label}</h2>
                      <p className={styles.toolDesc}>{tool.description}</p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    className={`${styles.pinCornerBtn} ${
                      isPinned ? styles.pinCornerBtnActive : ""
                    }`}
                    onClick={() => togglePinTool(tool.slug)}
                    aria-label={isPinned ? `Lepas pin ${tool.label}` : `Sematkan ${tool.label}`}
                    title={isPinned ? "Lepas dari Pinned" : "Sematkan ke Pinned"}
                  >
                    <Pin size={15} strokeWidth={2.5} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className={styles.panelFooter}>
            <span className={styles.privacyChip}>
              <ShieldCheck size={16} aria-hidden="true" />
              QR, Password &amp; file PDF diproses 100% lokal di browsermu
            </span>
            <span>Tekan Ctrl + K untuk cari cepat</span>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        Dolphin Toolkit · Cepat, privat, dan siap digunakan kapan saja.
      </footer>
    </div>
  );
}
