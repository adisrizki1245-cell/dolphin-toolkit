"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, NotebookPen, Pin, Search, X } from "lucide-react";
import { QUICK_ACTIONS, TOOLS } from "@/lib/tools-registry";
import { useToolkit } from "@/components/ToolkitProvider";
import { ToolIcon } from "@/components/ToolIcon";
import styles from "./GlobalSearch.module.css";

interface SearchResult {
  id: string;
  group: "Alat" | "Aksi Cepat" | "Catatan Kamu";
  title: string;
  subtitle: string;
  href: string;
  kind: "tool" | "action" | "note";
  slug?: (typeof TOOLS)[number]["slug"];
  pinned?: boolean;
}

export function GlobalSearch({
  compact = false,
  id = "global-search-input",
}: {
  compact?: boolean;
  id?: string;
}) {
  const router = useRouter();
  const { notes } = useToolkit();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === "/" && !isTyping) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };

    const onClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    if (!q) {
      for (const tool of TOOLS) {
        list.push({
          id: `t-${tool.slug}`,
          group: "Alat",
          title: tool.label,
          subtitle: tool.description,
          href: tool.href,
          kind: "tool",
          slug: tool.slug,
        });
      }
      for (const qa of QUICK_ACTIONS.slice(0, 3)) {
        list.push({
          id: qa.id,
          group: "Aksi Cepat",
          title: qa.title,
          subtitle: qa.subtitle,
          href: qa.href,
          kind: "action",
          slug: qa.toolSlug,
        });
      }
      return list;
    }

    for (const tool of TOOLS) {
      const hay = [tool.label, tool.description, ...tool.keywords].join(" ").toLowerCase();
      if (hay.includes(q)) {
        list.push({
          id: `t-${tool.slug}`,
          group: "Alat",
          title: tool.label,
          subtitle: tool.description,
          href: tool.href,
          kind: "tool",
          slug: tool.slug,
        });
      }
    }

    for (const qa of QUICK_ACTIONS) {
      const hay = [qa.title, qa.subtitle, ...qa.keywords].join(" ").toLowerCase();
      if (hay.includes(q)) {
        list.push({
          id: qa.id,
          group: "Aksi Cepat",
          title: qa.title,
          subtitle: qa.subtitle,
          href: qa.href,
          kind: "action",
          slug: qa.toolSlug,
        });
      }
    }

    for (const note of notes) {
      const hay = [note.title, note.content, ...note.tags].join(" ").toLowerCase();
      if (hay.includes(q)) {
        list.push({
          id: `n-${note.id}`,
          group: "Catatan Kamu",
          title: note.title || "Catatan tanpa judul",
          subtitle: note.content.slice(0, 80) || "Catatan kosong",
          href: `/notes?id=${encodeURIComponent(note.id)}`,
          kind: "note",
          pinned: note.pinned,
        });
      }
    }

    return list.slice(0, 12);
  }, [notes, query]);

  const navigate = (item: SearchResult) => {
    setOpen(false);
    setQuery("");
    router.push(item.href);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === "Enter" && results[activeIndex]) {
      e.preventDefault();
      navigate(results[activeIndex]);
    }
  };

  const grouped = useMemo(() => {
    const map = new Map<string, SearchResult[]>();
    for (const r of results) {
      const existing = map.get(r.group) ?? [];
      existing.push(r);
      map.set(r.group, existing);
    }
    return Array.from(map.entries());
  }, [results]);

  let flatIdx = -1;

  return (
    <div ref={wrapperRef} className={`${styles.wrapper} ${compact ? styles.compact : ""}`}>
      <div className={styles.inputPill}>
        <label htmlFor={id} className="srOnly">
          Cari alat, aksi cepat, atau catatan
        </label>
        <input
          ref={inputRef}
          id={id}
          type="text"
          className={styles.input}
          placeholder="what do you want?"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
        />
        {query ? (
          <button
            type="button"
            className={styles.searchIconBtn}
            onClick={() => {
              setQuery("");
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
            aria-label="Hapus pencarian"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        ) : (
          <span className={styles.kbdHint}>Ctrl K</span>
        )}
        <button
          type="button"
          className={styles.searchIconBtn}
          onClick={() => {
            if (results[activeIndex]) navigate(results[activeIndex]);
            else {
              inputRef.current?.focus();
              setOpen(true);
            }
          }}
          aria-label="Cari"
        >
          <Search size={compact ? 19 : 23} strokeWidth={2.6} />
        </button>
      </div>

      {open && (
        <div
          id={`${id}-listbox`}
          className={styles.dropdown}
          role="listbox"
          aria-label="Hasil pencarian"
        >
          {results.length === 0 ? (
            <div className={styles.empty}>
              Tidak ada hasil untuk &ldquo;{query}&rdquo;. Coba kata kunci seperti{" "}
              <strong>pdf</strong>, <strong>qr</strong>, <strong>kurs</strong>, atau{" "}
              <strong>password</strong>.
            </div>
          ) : (
            grouped.map(([group, items]) => (
              <div key={group}>
                <div className={styles.groupLabel}>{group}</div>
                {items.map((item) => {
                  flatIdx++;
                  const idx = flatIdx;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      className={`${styles.resultItem} ${active ? styles.resultItemActive : ""}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => navigate(item)}
                    >
                      <span className={styles.resultIcon}>
                        {item.kind === "note" ? (
                          item.pinned ? <Pin size={18} /> : <NotebookPen size={18} />
                        ) : item.slug ? (
                          <ToolIcon slug={item.slug} size={19} />
                        ) : (
                          <ArrowRight size={18} />
                        )}
                      </span>
                      <span className={styles.resultText}>
                        <div className={styles.resultTitle}>{item.title}</div>
                        <div className={styles.resultSub}>{item.subtitle}</div>
                      </span>
                      <ArrowRight size={16} color="#8a7c9e" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
