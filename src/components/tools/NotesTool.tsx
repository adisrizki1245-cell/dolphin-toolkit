"use client";

import React, { useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Download,
  FileDown,
  Pin,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell/AppShell";
import { useToolkit } from "@/components/ToolkitProvider";
import { textToPdf, triggerBytesDownload } from "@/lib/pdf";
import type { NoteItem } from "@/lib/storage";
import styles from "./NotesTool.module.css";

function NoteEditor({
  note,
  isSignedIn,
  onSave,
  onDelete,
  onNotify,
}: {
  note: NoteItem;
  isSignedIn: boolean;
  onSave: (
    id: string,
    patch: Partial<Pick<NoteItem, "title" | "content" | "tags" | "pinned">>
  ) => Promise<NoteItem | null>;
  onDelete: (id: string) => Promise<void>;
  onNotify: (msg: string, kind?: "success" | "error" | "info") => void;
}) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [tags, setTags] = useState<string[]>(note.tags);
  const [tagDraft, setTagDraft] = useState("");
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [exportingPdf, setExportingPdf] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleSave = (patch: { title?: string; content?: string; tags?: string[] }) => {
    setSaveState("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      await onSave(note.id, patch);
      setSaveState("saved");
    }, 360);
  };

  const handleAddTag = () => {
    const cleaned = tagDraft.trim().replace(/^#/, "");
    if (!cleaned) return;
    if (tags.includes(cleaned)) {
      setTagDraft("");
      return;
    }
    const next = [...tags, cleaned];
    setTags(next);
    setTagDraft("");
    scheduleSave({ tags: next });
  };

  const handleRemoveTag = (target: string) => {
    const next = tags.filter((t) => t !== target);
    setTags(next);
    scheduleSave({ tags: next });
  };

  const handleTogglePin = async () => {
    const next = !note.pinned;
    await onSave(note.id, { pinned: next });
    onNotify(
      next ? "Catatan disematkan ke Pinned content" : "Pin catatan dilepas",
      "info"
    );
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const pdfBytes = await textToPdf(content || "(Catatan kosong)", {
        title: title || "Catatan Dolphin Toolkit",
        pageSize: "a4",
        marginPt: 48,
        fontSize: 12,
      });
      const safeName = (title || "catatan")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      triggerBytesDownload(pdfBytes, `${safeName || "catatan"}.pdf`);
      onNotify("Catatan berhasil diekspor ke PDF!", "success");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Gagal mengekspor PDF", "error");
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <>
      <div className={styles.editorToolbar}>
        <span className={styles.statusText}>
          {saveState === "saving"
            ? "Menyimpan..."
            : isSignedIn
            ? "Tersimpan di cloud"
            : "Tersimpan lokal di browser"}
        </span>

        <div className={styles.toolbarGroup}>
          <button
            id="note-pin-btn"
            type="button"
            className={note.pinned ? "btnPrimary" : "btnSecondary"}
            style={{ padding: "7px 14px", fontSize: "0.82rem" }}
            onClick={handleTogglePin}
          >
            <Pin size={14} strokeWidth={2.6} />
            {note.pinned ? "Pinned" : "Pin"}
          </button>
          <button
            id="note-export-pdf-btn"
            type="button"
            className="btnSecondary"
            style={{ padding: "7px 14px", fontSize: "0.82rem" }}
            onClick={handleExportPdf}
            disabled={exportingPdf}
          >
            <FileDown size={15} />
            {exportingPdf ? "Membuat..." : "Ekspor PDF"}
          </button>
          <button
            id="note-delete-btn"
            type="button"
            className="btnDanger"
            onClick={async () => {
              await onDelete(note.id);
              onNotify("Catatan dihapus", "info");
            }}
          >
            <Trash2 size={14} />
            Hapus
          </button>
        </div>
      </div>

      <input
        id="note-title-input"
        type="text"
        className={styles.titleInput}
        placeholder="Judul catatan..."
        value={title}
        onChange={(e) => {
          const val = e.target.value;
          setTitle(val);
          scheduleSave({ title: val });
        }}
      />

      <div className={styles.tagsEditor}>
        {tags.map((tag) => (
          <span key={tag} className={styles.tagRemovable}>
            #{tag}
            <button
              type="button"
              className={styles.tagRemoveBtn}
              onClick={() => handleRemoveTag(tag)}
              aria-label={`Hapus tag ${tag}`}
            >
              <X size={13} />
            </button>
          </span>
        ))}
        <input
          id="note-tag-input"
          type="text"
          className={styles.tagInput}
          placeholder="+ tambah tag"
          value={tagDraft}
          onChange={(e) => setTagDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              handleAddTag();
            }
          }}
          onBlur={handleAddTag}
        />
      </div>

      <textarea
        id="note-content-input"
        className={styles.bodyTextarea}
        placeholder="Tulis catatan di sini... (mendukung heading # / ## dan daftar - untuk ekspor PDF yang rapi)"
        value={content}
        onChange={(e) => {
          const val = e.target.value;
          setContent(val);
          scheduleSave({ content: val });
        }}
      />
    </>
  );
}

export function NotesTool() {
  const params = useSearchParams();
  const urlNoteId = params.get("id");
  const { notes, createNote, updateNote, deleteNote, toast, user } = useToolkit();

  const [manualSelectedId, setManualSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const selectedId = useMemo(() => {
    if (manualSelectedId && notes.some((n) => n.id === manualSelectedId)) {
      return manualSelectedId;
    }
    if (urlNoteId && notes.some((n) => n.id === urlNoteId)) {
      return urlNoteId;
    }
    return notes[0]?.id ?? null;
  }, [manualSelectedId, notes, urlNoteId]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId]
  );

  const allTags = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((n) => n.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => {
        if (pinnedOnly && !n.pinned) return false;
        if (activeTag && !n.tags.includes(activeTag)) return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [activeTag, notes, pinnedOnly, search]);

  const handleNewNote = async () => {
    const created = await createNote({
      title: "",
      content: "",
      tags: activeTag ? [activeTag] : [],
      pinned: false,
    });
    setManualSelectedId(created.id);
    toast("Catatan baru siap ditulis", "success");
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(notes, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dolphin-notes.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Semua catatan diekspor ke JSON", "success");
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Array<{
        title?: string;
        content?: string;
        tags?: string[];
        pinned?: boolean;
      }>;
      if (!Array.isArray(parsed)) throw new Error("Format JSON harus berupa array catatan");
      let count = 0;
      for (const item of parsed.slice(0, 50)) {
        await createNote({
          title: typeof item.title === "string" ? item.title : "",
          content: typeof item.content === "string" ? item.content : "",
          tags: Array.isArray(item.tags)
            ? item.tags.filter((t): t is string => typeof t === "string")
            : [],
          pinned: Boolean(item.pinned),
        });
        count++;
      }
      toast(`${count} catatan berhasil diimpor!`, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "File JSON tidak valid", "error");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <AppShell activeTool="notes">
      <div className={styles.layout}>
        <aside className={styles.sidebar} aria-label="Daftar catatan">
          <button
            id="notes-new-btn"
            type="button"
            className="btnPrimary"
            onClick={handleNewNote}
          >
            <Plus size={18} strokeWidth={2.6} />
            Catatan Baru
          </button>

          <div className={styles.searchRow}>
            <Search size={16} className={styles.searchIcon} aria-hidden="true" />
            <input
              id="notes-search-input"
              type="text"
              className={`fieldInput ${styles.searchInput}`}
              placeholder="Cari judul, isi, tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className={styles.filterRow}>
            <button
              type="button"
              className={`${styles.chip} ${pinnedOnly ? styles.chipActive : ""}`}
              onClick={() => setPinnedOnly((p) => !p)}
            >
              Pinned saja
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`${styles.chip} ${activeTag === tag ? styles.chipActive : ""}`}
                onClick={() => setActiveTag((cur) => (cur === tag ? null : tag))}
              >
                #{tag}
              </button>
            ))}
          </div>

          <div className={styles.list}>
            {filteredNotes.length === 0 ? (
              <p
                style={{
                  fontSize: "0.84rem",
                  color: "var(--ink-muted)",
                  textAlign: "center",
                  padding: "20px 8px",
                  fontWeight: 600,
                }}
              >
                Belum ada catatan yang cocok.
              </p>
            ) : (
              filteredNotes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  className={`${styles.noteCard} ${
                    note.id === selectedId ? styles.noteCardActive : ""
                  }`}
                  onClick={() => setManualSelectedId(note.id)}
                >
                  <div className={styles.noteCardHead}>
                    <span className={styles.noteCardTitle}>
                      {note.title || "Catatan tanpa judul"}
                    </span>
                    {note.pinned && (
                      <Pin size={14} color="#60a5fa" strokeWidth={2.6} aria-label="Pinned" />
                    )}
                  </div>
                  <div className={styles.noteCardPreview}>
                    {note.content || "Catatan kosong..."}
                  </div>
                  {note.tags.length > 0 && (
                    <div className={styles.noteCardTags}>
                      {note.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className={styles.tagBadge}>
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              ))
            )}
          </div>

          <div className={styles.sidebarFooter}>
            <button
              type="button"
              className="btnGhost"
              style={{ flex: 1 }}
              onClick={handleExportJson}
              disabled={notes.length === 0}
            >
              <Download size={15} />
              Ekspor
            </button>
            <button
              type="button"
              className="btnGhost"
              style={{ flex: 1 }}
              onClick={() => importInputRef.current?.click()}
            >
              <Upload size={15} />
              Impor
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json"
              hidden
              onChange={handleImportJson}
            />
          </div>
        </aside>

        <section className={styles.editor} aria-label="Editor catatan">
          {!activeNote ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyTitle}>Mulai tulis catatan cepatmu</div>
              <p style={{ maxWidth: 380, fontSize: "0.9rem" }}>
                Simpan ide, daftar tugas, atau ringkasan. Sematkan catatan penting agar langsung
                muncul di panel <strong>Pinned content</strong> beranda.
              </p>
              <button type="button" className="btnPrimary" onClick={handleNewNote}>
                <Plus size={18} />
                Buat Catatan Pertama
              </button>
            </div>
          ) : (
            <NoteEditor
              key={activeNote.id}
              note={activeNote}
              isSignedIn={Boolean(user)}
              onSave={updateNote}
              onDelete={deleteNote}
              onNotify={toast}
            />
          )}
        </section>
      </div>
    </AppShell>
  );
}
