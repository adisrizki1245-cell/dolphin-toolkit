"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeftRight, BookmarkPlus, Copy, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell/AppShell";
import { useToolkit } from "@/components/ToolkitProvider";
import {
  convertUnit,
  FALLBACK_RATES_USD,
  formatConvertedNumber,
  getTextStats,
  POPULAR_CURRENCIES,
  POPULAR_TIMEZONES,
  transformText,
  UNIT_CATEGORIES,
  type TextTransformKind,
  type UnitCategory,
} from "@/lib/converters";
import styles from "./ConverterTool.module.css";

type ConverterTab = "units" | "currency" | "time" | "text";

export function ConverterTool() {
  const params = useSearchParams();
  const initialTab = (params.get("tab") as ConverterTab) || "units";
  const { presets, addPreset, deletePreset, toast } = useToolkit();

  const [tab, setTab] = useState<ConverterTab>(
    ["units", "currency", "time", "text"].includes(initialTab) ? initialTab : "units"
  );

  // Unit converter state
  const [unitCat, setUnitCat] = useState<UnitCategory>("length");
  const [fromUnit, setFromUnit] = useState("km");
  const [toUnit, setToUnit] = useState("m");
  const [unitVal, setUnitVal] = useState("1");

  // Currency converter state
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_RATES_USD);
  const [rateSource, setRateSource] = useState<string>("loading");
  const [rateUpdated, setRateUpdated] = useState<string | null>(null);
  const [fromCur, setFromCur] = useState("USD");
  const [toCur, setToCur] = useState("IDR");
  const [curAmount, setCurAmount] = useState("10");

  // Timezone & date diff state
  const [dateInput, setDateInput] = useState(() => {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 16);
  });
  const [diffStart, setDiffStart] = useState("2026-12-01");
  const [diffEnd, setDiffEnd] = useState("2026-12-31");

  // Text helper state
  const [textInput, setTextInput] = useState("");
  const [textError, setTextError] = useState("");

  useEffect(() => {
    if (tab !== "currency") return;
    let active = true;
    fetch("/api/rates")
      .then((r) => r.json())
      .then((d: { rates?: Record<string, number>; source?: string; updatedAt?: string | null }) => {
        if (!active) return;
        if (d.rates) setRates(d.rates);
        setRateSource(d.source ?? "fallback");
        setRateUpdated(d.updatedAt ?? null);
      })
      .catch(() => {
        if (active) setRateSource("fallback");
      });
    return () => {
      active = false;
    };
  }, [tab]);

  const handleChangeCategory = (cat: UnitCategory) => {
    setUnitCat(cat);
    const units = UNIT_CATEGORIES[cat].units;
    setFromUnit(units[0].code);
    setToUnit(units[1]?.code ?? units[0].code);
  };

  const unitResult = useMemo(() => {
    const num = Number(unitVal);
    if (unitVal === "" || !Number.isFinite(num)) return "—";
    try {
      return formatConvertedNumber(convertUnit(num, unitCat, fromUnit, toUnit));
    } catch {
      return "—";
    }
  }, [fromUnit, toUnit, unitCat, unitVal]);

  const currencyResult = useMemo(() => {
    const amt = Number(curAmount);
    if (!Number.isFinite(amt)) return "—";
    const fromRate = rates[fromCur] ?? 1;
    const toRate = rates[toCur] ?? 1;
    const usd = amt / fromRate;
    const converted = usd * toRate;
    return new Intl.NumberFormat("id-ID", {
      maximumFractionDigits: converted < 10 ? 4 : 2,
    }).format(converted);
  }, [curAmount, fromCur, rates, toCur]);

  const dateDiffDays = useMemo(() => {
    const a = new Date(diffStart).getTime();
    const b = new Date(diffEnd).getTime();
    if (Number.isNaN(a) || Number.isNaN(b)) return null;
    const days = Math.round((b - a) / (1000 * 60 * 60 * 24));
    return days;
  }, [diffEnd, diffStart]);

  const textStats = useMemo(() => getTextStats(textInput), [textInput]);
  const converterPresets = useMemo(
    () => presets.filter((p) => p.kind === "converter"),
    [presets]
  );

  const applyTransform = (kind: TextTransformKind) => {
    setTextError("");
    try {
      setTextInput(transformText(textInput, kind));
    } catch (err) {
      setTextError(err instanceof Error ? err.message : "Gagal memproses teks");
    }
  };

  const saveUnitPreset = async () => {
    await addPreset({
      kind: "converter",
      label: `${UNIT_CATEGORIES[unitCat].label}: ${fromUnit} → ${toUnit}`,
      payload: { tab: "units", unitCat, fromUnit, toUnit },
    });
    toast("Preset konversi disimpan!", "success");
  };

  const copyText = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      toast("Berhasil disalin!", "success");
    } catch {
      toast("Gagal menyalin", "error");
    }
  };

  return (
    <AppShell activeTool="converter">
      <div className="tabBar" role="tablist" aria-label="Kategori konverter">
        <button
          id="conv-tab-units"
          type="button"
          role="tab"
          aria-selected={tab === "units"}
          className={`tabBtn ${tab === "units" ? "tabBtnActive" : ""}`}
          onClick={() => setTab("units")}
        >
          Satuan
        </button>
        <button
          id="conv-tab-currency"
          type="button"
          role="tab"
          aria-selected={tab === "currency"}
          className={`tabBtn ${tab === "currency" ? "tabBtnActive" : ""}`}
          onClick={() => setTab("currency")}
        >
          Mata Uang
        </button>
        <button
          id="conv-tab-time"
          type="button"
          role="tab"
          aria-selected={tab === "time"}
          className={`tabBtn ${tab === "time" ? "tabBtnActive" : ""}`}
          onClick={() => setTab("time")}
        >
          Waktu &amp; Durasi
        </button>
        <button
          id="conv-tab-text"
          type="button"
          role="tab"
          aria-selected={tab === "text"}
          className={`tabBtn ${tab === "text" ? "tabBtnActive" : ""}`}
          onClick={() => setTab("text")}
        >
          Teks &amp; JSON
        </button>
      </div>

      {tab === "units" && (
        <div className={styles.panel}>
          <div className={styles.catRow}>
            {(Object.keys(UNIT_CATEGORIES) as UnitCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`${styles.catBtn} ${unitCat === cat ? styles.catBtnActive : ""}`}
                onClick={() => handleChangeCategory(cat)}
              >
                {UNIT_CATEGORIES[cat].label}
              </button>
            ))}
          </div>

          <div className={styles.convGrid}>
            <div className={styles.convBox}>
              <label className="fieldLabel" htmlFor="unit-from-select">Dari</label>
              <select
                id="unit-from-select"
                className="fieldSelect"
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
              >
                {UNIT_CATEGORIES[unitCat].units.map((u) => (
                  <option key={u.code} value={u.code}>
                    {u.label}
                  </option>
                ))}
              </select>
              <input
                id="unit-from-value"
                type="number"
                className={`fieldInput ${styles.bigInput}`}
                value={unitVal}
                onChange={(e) => setUnitVal(e.target.value)}
              />
            </div>

            <button
              type="button"
              className={styles.swapBtn}
              aria-label="Tukar satuan"
              onClick={() => {
                setFromUnit(toUnit);
                setToUnit(fromUnit);
              }}
            >
              <ArrowLeftRight size={20} />
            </button>

            <div className={styles.convBox}>
              <label className="fieldLabel" htmlFor="unit-to-select">Ke</label>
              <select
                id="unit-to-select"
                className="fieldSelect"
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
              >
                {UNIT_CATEGORIES[unitCat].units.map((u) => (
                  <option key={u.code} value={u.code}>
                    {u.label}
                  </option>
                ))}
              </select>
              <div
                id="unit-result-value"
                className={`fieldInput ${styles.bigInput}`}
                style={{ background: "rgba(37, 99, 235, 0.14)", color: "#60a5fa", borderColor: "rgba(96, 165, 250, 0.28)" }}
              >
                {unitResult}
              </div>
            </div>
          </div>

          <div className={styles.metaRow}>
            <span>
              {unitVal || 0} {fromUnit} = <strong>{unitResult}</strong> {toUnit}
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btnSecondary" onClick={() => copyText(unitResult)}>
                <Copy size={15} />
                Salin Hasil
              </button>
              <button type="button" className="btnPrimary" onClick={saveUnitPreset}>
                <BookmarkPlus size={15} />
                Simpan Preset
              </button>
            </div>
          </div>

          {converterPresets.length > 0 && (
            <div className={styles.presetList}>
              {converterPresets.map((p) => (
                <div key={p.id} className={styles.presetChip}>
                  <button
                    type="button"
                    style={{ border: "none", background: "transparent", fontWeight: 800 }}
                    onClick={() => {
                      const cat = p.payload.unitCat as UnitCategory;
                      if (cat && UNIT_CATEGORIES[cat]) {
                        setUnitCat(cat);
                        setFromUnit(String(p.payload.fromUnit));
                        setToUnit(String(p.payload.toUnit));
                      }
                    }}
                  >
                    {p.label}
                  </button>
                  <button
                    type="button"
                    style={{ border: "none", background: "transparent", color: "var(--danger)", display: "inline-flex" }}
                    onClick={() => deletePreset(p.id)}
                    aria-label="Hapus preset"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "currency" && (
        <div className={styles.panel}>
          <div className={styles.convGrid}>
            <div className={styles.convBox}>
              <label className="fieldLabel" htmlFor="cur-from-select">Mata Uang Asal</label>
              <select
                id="cur-from-select"
                className="fieldSelect"
                value={fromCur}
                onChange={(e) => setFromCur(e.target.value)}
              >
                {POPULAR_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                id="cur-amount-input"
                type="number"
                className={`fieldInput ${styles.bigInput}`}
                value={curAmount}
                onChange={(e) => setCurAmount(e.target.value)}
              />
            </div>

            <button
              type="button"
              className={styles.swapBtn}
              aria-label="Tukar mata uang"
              onClick={() => {
                setFromCur(toCur);
                setToCur(fromCur);
              }}
            >
              <ArrowLeftRight size={20} />
            </button>

            <div className={styles.convBox}>
              <label className="fieldLabel" htmlFor="cur-to-select">Mata Uang Tujuan</label>
              <select
                id="cur-to-select"
                className="fieldSelect"
                value={toCur}
                onChange={(e) => setToCur(e.target.value)}
              >
                {POPULAR_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <div
                id="cur-result-value"
                className={`fieldInput ${styles.bigInput}`}
                style={{ background: "rgba(37, 99, 235, 0.14)", color: "#60a5fa", borderColor: "rgba(96, 165, 250, 0.28)" }}
              >
                {currencyResult}
              </div>
            </div>
          </div>

          <div className={styles.metaRow}>
            <span>
              Sumber kurs:{" "}
              <strong>
                {rateSource === "live"
                  ? "Kurs online terbaru"
                  : rateSource === "cache"
                  ? "Cache server (maks 6 jam)"
                  : rateSource === "loading"
                  ? "Memuat kurs..."
                  : "Estimasi offline (fallback)"}
              </strong>
              {rateUpdated
                ? ` · Diperbarui ${new Date(rateUpdated).toLocaleString("id-ID")}`
                : ""}
            </span>
            <button
              type="button"
              className="btnSecondary"
              onClick={() => copyText(currencyResult)}
            >
              <Copy size={15} />
              Salin
            </button>
          </div>
        </div>
      )}

      {tab === "time" && (
        <div className={styles.panel}>
          <div style={{ maxWidth: 340 }}>
            <label className="fieldLabel" htmlFor="tz-source-input">
              Pilih tanggal &amp; waktu lokalmu
            </label>
            <input
              id="tz-source-input"
              type="datetime-local"
              className="fieldInput"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
            />
          </div>

          <div className={styles.tzGrid}>
            {POPULAR_TIMEZONES.map((tz) => {
              const dt = new Date(dateInput);
              const formatted = Number.isNaN(dt.getTime())
                ? "—"
                : new Intl.DateTimeFormat("id-ID", {
                    timeZone: tz.id,
                    weekday: "short",
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(dt);
              return (
                <div key={tz.id} className={styles.tzCard}>
                  <div className={styles.tzLabel}>{tz.label}</div>
                  <div className={styles.tzTime}>{formatted}</div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 22,
              paddingTop: 18,
              borderTop: "1px solid var(--border-subtle)",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 12,
              alignItems: "end",
            }}
          >
            <div>
              <label className="fieldLabel" htmlFor="diff-start">Tanggal Awal</label>
              <input id="diff-start" type="date" className="fieldInput" value={diffStart} onChange={(e) => setDiffStart(e.target.value)} />
            </div>
            <div>
              <label className="fieldLabel" htmlFor="diff-end">Tanggal Akhir</label>
              <input id="diff-end" type="date" className="fieldInput" value={diffEnd} onChange={(e) => setDiffEnd(e.target.value)} />
            </div>
            <div className={styles.tzCard}>
              <div className={styles.tzLabel}>Selisih Durasi</div>
              <div className={styles.tzTime}>
                {dateDiffDays === null
                  ? "—"
                  : `${Math.abs(dateDiffDays)} hari (${(Math.abs(dateDiffDays) / 7).toFixed(1)} minggu)`}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "text" && (
        <div className={styles.panel}>
          <label className="fieldLabel" htmlFor="text-helper-input">
            Masukkan teks, JSON, Base64, atau URL
          </label>
          <textarea
            id="text-helper-input"
            className="fieldTextarea"
            rows={7}
            placeholder='Contoh: halo dunia dolphin  atau  {"nama":"Dolphin","aktif":true}'
            value={textInput}
            onChange={(e) => {
              setTextError("");
              setTextInput(e.target.value);
            }}
          />

          {textError && (
            <p style={{ color: "var(--danger)", fontWeight: 800, fontSize: "0.86rem", marginTop: 8 }}>
              {textError}
            </p>
          )}

          <div className={styles.textActions}>
            {(
              [
                ["upper", "UPPERCASE"],
                ["lower", "lowercase"],
                ["title", "Title Case"],
                ["sentence", "Sentence case"],
                ["camel", "camelCase"],
                ["snake", "snake_case"],
                ["kebab", "kebab-case"],
                ["base64-encode", "Base64 Encode"],
                ["base64-decode", "Base64 Decode"],
                ["url-encode", "URL Encode"],
                ["url-decode", "URL Decode"],
                ["json-pretty", "Format JSON"],
                ["json-minify", "Minify JSON"],
              ] as Array<[TextTransformKind, string]>
            ).map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                className={styles.textBtn}
                onClick={() => applyTransform(kind)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className={styles.metaRow}>
            <div className={styles.statsBar} style={{ marginTop: 0 }}>
              <span>{textStats.words} kata</span>
              <span>{textStats.chars} karakter</span>
              <span>{textStats.charsNoSpaces} tanpa spasi</span>
              <span>{textStats.lines} baris</span>
              <span>~{textStats.readMinutes} menit baca</span>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btnGhost" onClick={() => setTextInput("")}>
                Bersihkan
              </button>
              <button
                type="button"
                className="btnPrimary"
                onClick={() => copyText(textInput)}
                disabled={!textInput}
              >
                <Copy size={15} />
                Salin
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
