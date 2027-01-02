"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  LayoutGrid,
  List,
  Pin,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { TOOLS, type ToolCategory, type ToolSlug } from "@/lib/tools-registry";
import { useToolkit } from "@/components/ToolkitProvider";
import { AppShell } from "@/components/AppShell/AppShell";
import { ToolIcon } from "@/components/ToolIcon";
import styles from "@/app/page.module.css";

type CategoryFilter = "Semua" | ToolCategory;
type SortMode = "default" | "pinned" | "alpha";

export function HomeClient() {
  const router = useRouter();
  const { user, notes, calcHistory, presets, pinnedTools, togglePinTool, createNote, toast } =
    useToolkit();

  const [category, setCategory] = useState<CategoryFilter>("Semua");
  const [sortBy, setSortBy] = useState<SortMode>("default");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const statsBySlug = useMemo<
    Record<ToolSlug, Array<{ label: string; value: string }>>
  >(() => {
    const pinnedNotesCount = notes.filter((n) => n.pinned).length;
    const convPresets = presets.filter((p) => p.kind === "converter").length;
    const pdfPresets = presets.filter((p) => p.kind === "pdf").length;
    const qrPresets = presets.filter((p) => p.kind === "qr").length;
    return {
      notes: [
        { label: "Total", value: `${notes.length} catatan` },
        { label: "Pinned", value: `${pinnedNotesCount}` },
        { label: "Storage", value: user ? "Cloud" : "Lokal" },
      ],
      pdf: [
        { label: "Fitur", value: "6 alat" },
        { label: "Preset", value: `${pdfPresets}` },
        { label: "Proses", value: "Lokal" },
      ],
      calculator: [
        { label: "Mode", value: "3 mode" },
        { label: "Riwayat", value: `${calcHistory.length}` },
        { label: "Parser", value: "Aman" },
      ],
      converter: [
        { label: "Kategori", value: "4 tab" },
        { label: "Preset", value: `${convPresets}` },
        { label: "Kurs", value: "Cache 6j" },
      ],
      qr: [
        { label: "Format", value: "PNG/SVG" },
        { label: "Preset", value: `${qrPresets}` },
        { label: "Proses", value: "Lokal" },
      ],
      password: [
        { label: "Mode", value: "3 mode" },
        { label: "Engine", value: "CSPRNG" },
        { label: "Privasi", value: "100% Lokal" },
      ],
    };
  }, [calcHistory.length, notes, presets, user]);

  const displayedTools = useMemo(() => {
    let list =
      category === "Semua"
        ? [...TOOLS]
        : TOOLS.filter((t) => t.category === category);

    if (sortBy === "alpha") {
      list = list.sort((a, b) => a.label.localeCompare(b.label));
    } else if (sortBy === "pinned") {
      list = list.sort((a, b) => {
        const ap = pinnedTools.includes(a.slug) ? 0 : 1;
        const bp = pinnedTools.includes(b.slug) ? 0 : 1;
        return ap - bp;
      });
    }
    return list;
  }, [category, pinnedTools, sortBy]);

  const recentNotes = useMemo(() => notes.slice(0, 3), [notes]);

  const handleQuickNewNote = async () => {
    const created = await createNote({ title: "", content: "", tags: [], pinned: false });
    toast("Catatan baru siap ditulis!", "success");
    router.push(`/notes?id=${encodeURIComponent(created.id)}`);
  };

  return (
    <AppShell activeTool="dashboard">
      <div className={styles.toolbar}>
        <div className={styles.filterGroup}>
          <label className={styles.selectPill}>
            <span>Kategori</span>
            <select
              id="dashboard-category-select"
              className={styles.selectNative}
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryFilter)}
            >
              <option value="Semua">Semua</option>
              <option value="Produktif">Produktif</option>
              <option value="Dokumen">Dokumen</option>
              <option value="Utilitas">Utilitas</option>
              <option value="Keamanan">Keamanan</option>
            </select>
          </label>

          <label className={styles.selectPill}>
            <span>Urutkan</span>
            <select
              id="dashboard-sort-select"
              className={styles.selectNative}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
            >
              <option value="default">Default</option>
              <option value="pinned">Pinned dulu</option>
              <option value="alpha">A – Z</option>
            </select>
          </label>
        </div>

        <div className={styles.actionGroup}>
          <div className={styles.viewSwitch} role="group" aria-label="Mode tampilan">
            <button
              id="dashboard-view-grid"
              type="button"
              className={`${styles.viewBtn} ${viewMode === "grid" ? styles.viewBtnActive : ""}`}
              onClick={() => setViewMode("grid")}
              aria-label="Tampilan grid"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              id="dashboard-view-list"
              type="button"
              className={`${styles.viewBtn} ${viewMode === "list" ? styles.viewBtnActive : ""}`}
              onClick={() => setViewMode("list")}
              aria-label="Tampilan daftar"
            >
              <List size={16} />
            </button>
          </div>

          <button
            id="dashboard-new-note-btn"
            type="button"
            className="btnPrimary"
            onClick={handleQuickNewNote}
          >
            <Plus size={16} strokeWidth={2.6} />
            <span>Catatan Baru</span>
          </button>
        </div>
      </div>

      <section
        id="workspace"
        className={viewMode === "grid" ? styles.grid : styles.listView}
        aria-label="Daftar alat utilitas Dolphin Toolkit"
      >
        {displayedTools.map((tool) => {
          const isPinned = pinnedTools.includes(tool.slug);
          const stats = statsBySlug[tool.slug];
          return (
            <div key={tool.slug} className={styles.cardWrap}>
              <Link id={`tool-card-${tool.slug}`} href={tool.href} className={styles.card}>
                <div className={styles.cardTop}>
                  <span
                    className={styles.iconBadge}
                    style={{ background: tool.accentBg, color: tool.accentFg }}
                  >
                    <ToolIcon slug={tool.slug} size={22} strokeWidth={2.3} />
                  </span>
                </div>

                <div className={styles.titleRow}>
                  <h2 className={styles.cardTitle}>{tool.label}</h2>
                  <span className={styles.categoryTag}>{tool.category}</span>
                </div>

                <div className={styles.metaGrid}>
                  {stats.map((s) => (
                    <div key={s.label}>
                      <div className={styles.metaLabel}>{s.label}</div>
                      <div className={styles.metaVal}>{s.value}</div>
                    </div>
                  ))}
                </div>

                <p className={styles.cardDesc}>{tool.description}</p>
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
                <Pin size={15} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </section>

      {recentNotes.length > 0 && (
        <section aria-label="Catatan terbaru">
          <div className={styles.sectionHead}>
            <h2 className={styles.sectionTitle}>Catatan Terbaru</h2>
            <Link href="/notes" className={styles.seeAllLink}>
              Lihat semua <ArrowRight size={14} />
            </Link>
          </div>
          <div className={styles.notesStrip}>
            {recentNotes.map((note) => (
              <Link
                key={note.id}
                href={`/notes?id=${encodeURIComponent(note.id)}`}
                className={styles.noteMiniCard}
              >
                <div className={styles.noteMiniTitle}>
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {note.title || "Catatan tanpa judul"}
                  </span>
                  {note.pinned && <Pin size={13} color="#60a5fa" strokeWidth={2.5} />}
                </div>
                <p className={styles.noteMiniBody}>{note.content || "Catatan kosong..."}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <footer className={styles.footerHint}>
        <span className={styles.privacyInline}>
          <ShieldCheck size={15} aria-hidden="true" />
          QR Code, Password, dan seluruh file PDF diproses 100% lokal di browsermu
        </span>
        <span>Tekan Ctrl + K untuk pencarian cepat</span>
      </footer>
    </AppShell>
  );
}
