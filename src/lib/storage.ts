import type { ToolSlug } from "./tools-registry";

export interface NoteItem {
  id: string;
  clientId?: string;
  title: string;
  content: string;
  tags: string[];
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CalcHistoryItem {
  id: string;
  clientId?: string;
  mode: "standard" | "scientific" | "percent";
  expression: string;
  result: string;
  createdAt: string;
}

export interface SavedPresetItem {
  id: string;
  clientId?: string;
  kind: "converter" | "qr" | "pdf";
  label: string;
  payload: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

const KEYS = {
  notes: "dolphin_v1_notes",
  history: "dolphin_v1_calc_history",
  presets: "dolphin_v1_presets",
  pinnedTools: "dolphin_v1_pinned_tools",
};

export function makeClientId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `local_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadLocalNotes(): NoteItem[] {
  return readJson<NoteItem[]>(KEYS.notes, []);
}

export function saveLocalNotes(notes: NoteItem[]): void {
  writeJson(KEYS.notes, notes);
}

export function loadLocalCalcHistory(): CalcHistoryItem[] {
  return readJson<CalcHistoryItem[]>(KEYS.history, []);
}

export function saveLocalCalcHistory(items: CalcHistoryItem[]): void {
  writeJson(KEYS.history, items.slice(0, 50));
}

export function loadLocalPresets(): SavedPresetItem[] {
  return readJson<SavedPresetItem[]>(KEYS.presets, []);
}

export function saveLocalPresets(items: SavedPresetItem[]): void {
  writeJson(KEYS.presets, items.slice(0, 60));
}

export function loadPinnedTools(): ToolSlug[] {
  return readJson<ToolSlug[]>(KEYS.pinnedTools, []);
}

export function savePinnedTools(slugs: ToolSlug[]): void {
  writeJson(KEYS.pinnedTools, slugs);
}

export function getGuestDataSummary() {
  const notes = loadLocalNotes();
  const history = loadLocalCalcHistory();
  const presets = loadLocalPresets();
  return {
    notesCount: notes.length,
    historyCount: history.length,
    presetsCount: presets.length,
    total: notes.length + history.length + presets.length,
    notes,
    history,
    presets,
  };
}

export function clearSyncedGuestData(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEYS.notes);
  window.localStorage.removeItem(KEYS.history);
  window.localStorage.removeItem(KEYS.presets);
}
