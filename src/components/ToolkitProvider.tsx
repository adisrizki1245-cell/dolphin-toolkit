"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ToolSlug } from "@/lib/tools-registry";
import {
  clearSyncedGuestData,
  getGuestDataSummary,
  loadLocalCalcHistory,
  loadLocalNotes,
  loadLocalPresets,
  loadPinnedTools,
  makeClientId,
  saveLocalCalcHistory,
  saveLocalNotes,
  saveLocalPresets,
  savePinnedTools,
  type CalcHistoryItem,
  type NoteItem,
  type SavedPresetItem,
} from "@/lib/storage";

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
}

export interface ToastItem {
  id: string;
  message: string;
  kind: "success" | "error" | "info";
}

interface ToolkitContextValue {
  user: AuthUser | null;
  authReady: boolean;
  authModalOpen: boolean;
  authModalMode: "login" | "register";
  openAuthModal: (mode?: "login" | "register") => void;
  closeAuthModal: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;

  // Pending guest -> cloud merge
  pendingGuestCount: number;
  mergeGuestData: () => Promise<void>;
  dismissGuestMerge: () => void;

  // Notes
  notes: NoteItem[];
  notesLoading: boolean;
  createNote: (data?: Partial<Pick<NoteItem, "title" | "content" | "tags" | "pinned">>) => Promise<NoteItem>;
  updateNote: (
    id: string,
    patch: Partial<Pick<NoteItem, "title" | "content" | "tags" | "pinned">>
  ) => Promise<NoteItem | null>;
  deleteNote: (id: string) => Promise<void>;

  // Calculator history
  calcHistory: CalcHistoryItem[];
  addCalcHistory: (item: {
    mode: CalcHistoryItem["mode"];
    expression: string;
    result: string;
  }) => Promise<void>;
  clearCalcHistory: () => Promise<void>;

  // Presets (converter, qr, pdf)
  presets: SavedPresetItem[];
  addPreset: (item: {
    kind: SavedPresetItem["kind"];
    label: string;
    payload: Record<string, unknown>;
  }) => Promise<SavedPresetItem>;
  deletePreset: (id: string) => Promise<void>;

  // Pinned tools (stored locally for instant sidebar launcher customization)
  pinnedTools: ToolSlug[];
  togglePinTool: (slug: ToolSlug) => void;

  // Toasts
  toasts: ToastItem[];
  toast: (message: string, kind?: ToastItem["kind"]) => void;
  dismissToast: (id: string) => void;
}

const ToolkitContext = createContext<ToolkitContextValue | null>(null);

export function ToolkitProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [calcHistory, setCalcHistory] = useState<CalcHistoryItem[]>([]);
  const [presets, setPresets] = useState<SavedPresetItem[]>([]);
  const [pinnedTools, setPinnedTools] = useState<ToolSlug[]>([]);
  const [pendingGuestCount, setPendingGuestCount] = useState(0);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message: string, kind: ToastItem["kind"] = "info") => {
    const id = makeClientId();
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const fetchCloudData = useCallback(async () => {
    setNotesLoading(true);
    try {
      const [notesRes, histRes, presetRes] = await Promise.all([
        fetch("/api/notes", { cache: "no-store" }),
        fetch("/api/history", { cache: "no-store" }),
        fetch("/api/presets", { cache: "no-store" }),
      ]);

      if (notesRes.ok) {
        const d = (await notesRes.json()) as { notes: NoteItem[] };
        setNotes(d.notes);
      }
      if (histRes.ok) {
        const d = (await histRes.json()) as { items: CalcHistoryItem[] };
        setCalcHistory(d.items);
      }
      if (presetRes.ok) {
        const d = (await presetRes.json()) as { presets: SavedPresetItem[] };
        setPresets(d.presets);
      }
    } catch {
      toast("Gagal memuat data cloud. Periksa koneksi.", "error");
    } finally {
      setNotesLoading(false);
    }
  }, [toast]);

  const hydrateGuestData = useCallback(() => {
    setNotes(loadLocalNotes());
    setCalcHistory(loadLocalCalcHistory());
    setPresets(loadLocalPresets());
    setNotesLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) throw new Error("auth check failed");
        const data = (await res.json()) as { user: AuthUser | null };
        if (!active) return;
        setPinnedTools(loadPinnedTools());
        setUser(data.user);
        if (data.user) {
          await fetchCloudData();
          const guest = getGuestDataSummary();
          if (guest.total > 0) setPendingGuestCount(guest.total);
        } else {
          hydrateGuestData();
        }
      } catch {
        if (!active) return;
        setPinnedTools(loadPinnedTools());
        hydrateGuestData();
      } finally {
        if (active) setAuthReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchCloudData, hydrateGuestData]);

  const openAuthModal = useCallback((mode: "login" | "register" = "login") => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const mergeGuestData = useCallback(async () => {
    const guest = getGuestDataSummary();
    if (guest.total === 0) {
      setPendingGuestCount(0);
      return;
    }

    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes: guest.notes.map((n) => ({
            clientId: n.clientId || n.id,
            title: n.title,
            content: n.content,
            tags: n.tags,
            pinned: n.pinned,
            updatedAt: n.updatedAt,
          })),
          calcHistory: guest.history.map((h) => ({
            clientId: h.clientId || h.id,
            mode: h.mode,
            expression: h.expression,
            result: h.result,
            createdAt: h.createdAt,
          })),
          presets: guest.presets.map((p) => ({
            clientId: p.clientId || p.id,
            kind: p.kind,
            label: p.label,
            payload: p.payload,
          })),
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || "Gagal menyinkronkan data");
      }
      clearSyncedGuestData();
      setPendingGuestCount(0);
      await fetchCloudData();
      toast("Data lokal berhasil digabungkan ke akunmu!", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal sinkron data", "error");
    }
  }, [fetchCloudData, toast]);

  const dismissGuestMerge = useCallback(() => {
    setPendingGuestCount(0);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        user?: AuthUser;
        error?: string;
      };
      if (!res.ok || !data.user) {
        throw new Error(data.error || "Email atau password salah");
      }
      setUser(data.user);
      await fetchCloudData();
      const guest = getGuestDataSummary();
      if (guest.total > 0) {
        setPendingGuestCount(guest.total);
      } else {
        setAuthModalOpen(false);
      }
      toast(`Selamat datang kembali, ${data.user.name || data.user.email}!`, "success");
    },
    [fetchCloudData, toast]
  );

  const register = useCallback(
    async (email: string, password: string, name?: string) => {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name: name?.trim() || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        user?: AuthUser;
        error?: string;
      };
      if (!res.ok || !data.user) {
        throw new Error(data.error || "Gagal membuat akun");
      }
      setUser(data.user);
      await fetchCloudData();
      const guest = getGuestDataSummary();
      if (guest.total > 0) {
        setPendingGuestCount(guest.total);
      } else {
        setAuthModalOpen(false);
      }
      toast("Akun berhasil dibuat! Data kamu kini tersinkron.", "success");
    },
    [fetchCloudData, toast]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
    setPendingGuestCount(0);
    hydrateGuestData();
    toast("Berhasil keluar. Sekarang dalam Mode Tamu.", "info");
  }, [hydrateGuestData, toast]);

  // Notes CRUD
  const createNote = useCallback(
    async (data?: Partial<Pick<NoteItem, "title" | "content" | "tags" | "pinned">>) => {
      const now = new Date().toISOString();
      const clientId = makeClientId();
      const draft: NoteItem = {
        id: clientId,
        clientId,
        title: data?.title ?? "",
        content: data?.content ?? "",
        tags: data?.tags ?? [],
        pinned: data?.pinned ?? false,
        createdAt: now,
        updatedAt: now,
      };

      if (user) {
        const res = await fetch("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        });
        if (!res.ok) throw new Error("Gagal membuat catatan");
        const { note } = (await res.json()) as { note: NoteItem };
        setNotes((prev) => [note, ...prev]);
        return note;
      }

      setNotes((prev) => {
        const next = [draft, ...prev];
        saveLocalNotes(next);
        return next;
      });
      return draft;
    },
    [user]
  );

  const updateNote = useCallback(
    async (
      id: string,
      patch: Partial<Pick<NoteItem, "title" | "content" | "tags" | "pinned">>
    ) => {
      const now = new Date().toISOString();
      let updatedLocal: NoteItem | null = null;

      setNotes((prev) => {
        const next = prev
          .map((n) => {
            if (n.id !== id) return n;
            updatedLocal = { ...n, ...patch, updatedAt: now };
            return updatedLocal;
          })
          .sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return b.updatedAt.localeCompare(a.updatedAt);
          });
        if (!user) saveLocalNotes(next);
        return next;
      });

      if (user) {
        try {
          const res = await fetch(`/api/notes/${encodeURIComponent(id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch),
          });
          if (res.ok) {
            const { note } = (await res.json()) as { note: NoteItem };
            setNotes((prev) =>
              prev
                .map((n) => (n.id === id ? note : n))
                .sort((a, b) => {
                  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
                  return b.updatedAt.localeCompare(a.updatedAt);
                })
            );
            return note;
          }
        } catch {
          toast("Gagal menyinkronkan perubahan catatan", "error");
        }
      }
      return updatedLocal;
    },
    [toast, user]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      setNotes((prev) => {
        const next = prev.filter((n) => n.id !== id);
        if (!user) saveLocalNotes(next);
        return next;
      });

      if (user) {
        await fetch(`/api/notes/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {
          toast("Gagal menghapus catatan dari server", "error");
        });
      }
    },
    [toast, user]
  );

  // Calc history
  const addCalcHistory = useCallback(
    async (item: {
      mode: CalcHistoryItem["mode"];
      expression: string;
      result: string;
    }) => {
      const clientId = makeClientId();
      const entry: CalcHistoryItem = {
        id: clientId,
        clientId,
        ...item,
        createdAt: new Date().toISOString(),
      };

      setCalcHistory((prev) => {
        const next = [entry, ...prev].slice(0, 50);
        if (!user) saveLocalCalcHistory(next);
        return next;
      });

      if (user) {
        try {
          const res = await fetch("/api/history", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(entry),
          });
          if (res.ok) {
            const data = (await res.json()) as { item: CalcHistoryItem };
            setCalcHistory((prev) =>
              prev.map((h) => (h.clientId === clientId ? data.item : h))
            );
          }
        } catch {
          // Ignore network blip for history
        }
      }
    },
    [user]
  );

  const clearCalcHistory = useCallback(async () => {
    setCalcHistory([]);
    if (!user) {
      saveLocalCalcHistory([]);
    } else {
      await fetch("/api/history", { method: "DELETE" }).catch(() => {});
    }
  }, [user]);

  // Presets
  const addPreset = useCallback(
    async (item: {
      kind: SavedPresetItem["kind"];
      label: string;
      payload: Record<string, unknown>;
    }) => {
      const now = new Date().toISOString();
      const clientId = makeClientId();
      const localItem: SavedPresetItem = {
        id: clientId,
        clientId,
        kind: item.kind,
        label: item.label,
        payload: item.payload,
        createdAt: now,
        updatedAt: now,
      };

      if (user) {
        const res = await fetch("/api/presets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(localItem),
        });
        if (!res.ok) throw new Error("Gagal menyimpan preset");
        const { preset } = (await res.json()) as { preset: SavedPresetItem };
        setPresets((prev) => [preset, ...prev]);
        return preset;
      }

      setPresets((prev) => {
        const next = [localItem, ...prev].slice(0, 60);
        saveLocalPresets(next);
        return next;
      });
      return localItem;
    },
    [user]
  );

  const deletePreset = useCallback(
    async (id: string) => {
      setPresets((prev) => {
        const next = prev.filter((p) => p.id !== id);
        if (!user) saveLocalPresets(next);
        return next;
      });
      if (user) {
        await fetch(`/api/presets?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(
          () => {}
        );
      }
    },
    [user]
  );

  const togglePinTool = useCallback(
    (slug: ToolSlug) => {
      setPinnedTools((prev) => {
        const exists = prev.includes(slug);
        const next = exists ? prev.filter((s) => s !== slug) : [...prev, slug];
        savePinnedTools(next);
        toast(exists ? "Alat dilepas dari Pinned" : "Alat disematkan ke Pinned", "info");
        return next;
      });
    },
    [toast]
  );

  return (
    <ToolkitContext.Provider
      value={{
        user,
        authReady,
        authModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        login,
        register,
        logout,
        pendingGuestCount,
        mergeGuestData,
        dismissGuestMerge,
        notes,
        notesLoading,
        createNote,
        updateNote,
        deleteNote,
        calcHistory,
        addCalcHistory,
        clearCalcHistory,
        presets,
        addPreset,
        deletePreset,
        pinnedTools,
        togglePinTool,
        toasts,
        toast,
        dismissToast,
      }}
    >
      {children}
    </ToolkitContext.Provider>
  );
}

export function useToolkit() {
  const ctx = useContext(ToolkitContext);
  if (!ctx) throw new Error("useToolkit harus digunakan di dalam ToolkitProvider");
  return ctx;
}
