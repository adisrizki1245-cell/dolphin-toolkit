"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Copy, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell/AppShell";
import { useToolkit } from "@/components/ToolkitProvider";
import {
  evaluatePasswordStrength,
  generatePassphrase,
  generatePassword,
} from "@/lib/password";
import styles from "./PasswordTool.module.css";

type PwMode = "random" | "passphrase" | "check";

const SCORE_COLORS = ["#b42318", "#d95d16", "#c48408", "#1f8c5e", "#16794f"];

export function PasswordTool() {
  const { toast } = useToolkit();
  const [mode, setMode] = useState<PwMode>("random");

  // Random string options
  const [length, setLength] = useState(18);
  const [uppercase, setUppercase] = useState(true);
  const [lowercase, setLowercase] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeSimilar, setExcludeSimilar] = useState(true);

  // Passphrase options
  const [words, setWords] = useState(4);
  const [separator, setSeparator] = useState("-");
  const [capitalize, setCapitalize] = useState(true);
  const [includeNumber, setIncludeNumber] = useState(true);

  // Generated / custom value
  const [value, setValue] = useState("");
  const [customInput, setCustomInput] = useState("");

  const regenerate = useCallback(() => {
    try {
      if (mode === "random") {
        setValue(
          generatePassword({
            length,
            uppercase,
            lowercase,
            numbers,
            symbols,
            excludeSimilar,
          })
        );
      } else if (mode === "passphrase") {
        setValue(
          generatePassphrase({
            words,
            separator,
            capitalize,
            includeNumber,
          })
        );
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Pilih minimal satu opsi", "error");
    }
  }, [
    capitalize,
    excludeSimilar,
    includeNumber,
    length,
    lowercase,
    mode,
    numbers,
    separator,
    symbols,
    toast,
    uppercase,
    words,
  ]);

  useEffect(() => {
    if (mode === "check") return;
    const timer = setTimeout(() => {
      regenerate();
    }, 0);
    return () => clearTimeout(timer);
  }, [mode, regenerate]);

  const activePw = mode === "check" ? customInput : value;
  const strength = useMemo(() => evaluatePasswordStrength(activePw), [activePw]);

  const copyPw = async () => {
    if (!activePw) return;
    try {
      await navigator.clipboard.writeText(activePw);
      toast("Password disalin ke clipboard!", "success");
    } catch {
      toast("Gagal menyalin", "error");
    }
  };

  return (
    <AppShell activeTool="password">
      <div className={styles.layout}>
        <div className={styles.main}>
          <div className="tabBar" role="tablist" aria-label="Mode password">
            <button
              id="pw-tab-random"
              type="button"
              role="tab"
              aria-selected={mode === "random"}
              className={`tabBtn ${mode === "random" ? "tabBtnActive" : ""}`}
              onClick={() => setMode("random")}
            >
              Random String
            </button>
            <button
              id="pw-tab-passphrase"
              type="button"
              role="tab"
              aria-selected={mode === "passphrase"}
              className={`tabBtn ${mode === "passphrase" ? "tabBtnActive" : ""}`}
              onClick={() => setMode("passphrase")}
            >
              Passphrase
            </button>
            <button
              id="pw-tab-check"
              type="button"
              role="tab"
              aria-selected={mode === "check"}
              className={`tabBtn ${mode === "check" ? "tabBtnActive" : ""}`}
              onClick={() => setMode("check")}
            >
              Cek Kekuatan
            </button>
          </div>

          {mode !== "check" ? (
            <>
              <div className={styles.outputCard}>
                <div id="pw-output-value" className={styles.passwordBox}>
                  {value || "—"}
                </div>
                <div className={styles.outputActions}>
                  <button
                    id="pw-copy-btn"
                    type="button"
                    className={styles.whiteBtn}
                    onClick={copyPw}
                  >
                    <Copy size={16} />
                    Salin Password
                  </button>
                  <button
                    id="pw-refresh-btn"
                    type="button"
                    className={styles.ghostLightBtn}
                    onClick={regenerate}
                  >
                    <RefreshCw size={16} />
                    Buat Baru
                  </button>
                </div>
              </div>

              <div className={styles.optionsCard}>
                {mode === "random" ? (
                  <>
                    <div className={styles.sliderRow}>
                      <div className={styles.sliderHead}>
                        <label htmlFor="pw-length-slider">Panjang Password</label>
                        <span className={styles.sliderVal}>{length} karakter</span>
                      </div>
                      <input
                        id="pw-length-slider"
                        type="range"
                        min={6}
                        max={64}
                        className={styles.slider}
                        value={length}
                        onChange={(e) => setLength(Number(e.target.value))}
                      />
                    </div>

                    <div className={styles.toggleGrid}>
                      <label className={styles.toggleItem}>
                        <input
                          type="checkbox"
                          checked={uppercase}
                          onChange={(e) => setUppercase(e.target.checked)}
                        />
                        Huruf Besar (A-Z)
                      </label>
                      <label className={styles.toggleItem}>
                        <input
                          type="checkbox"
                          checked={lowercase}
                          onChange={(e) => setLowercase(e.target.checked)}
                        />
                        Huruf Kecil (a-z)
                      </label>
                      <label className={styles.toggleItem}>
                        <input
                          type="checkbox"
                          checked={numbers}
                          onChange={(e) => setNumbers(e.target.checked)}
                        />
                        Angka (0-9)
                      </label>
                      <label className={styles.toggleItem}>
                        <input
                          type="checkbox"
                          checked={symbols}
                          onChange={(e) => setSymbols(e.target.checked)}
                        />
                        Simbol (!@#$%)
                      </label>
                      <label className={styles.toggleItem} style={{ gridColumn: "1 / -1" }}>
                        <input
                          type="checkbox"
                          checked={excludeSimilar}
                          onChange={(e) => setExcludeSimilar(e.target.checked)}
                        />
                        Hindari karakter mirip (0, O, 1, l, I)
                      </label>
                    </div>
                  </>
                ) : (
                  <>
                    <div className={styles.sliderRow}>
                      <div className={styles.sliderHead}>
                        <label htmlFor="pw-words-slider">Jumlah Kata</label>
                        <span className={styles.sliderVal}>{words} kata</span>
                      </div>
                      <input
                        id="pw-words-slider"
                        type="range"
                        min={3}
                        max={8}
                        className={styles.slider}
                        value={words}
                        onChange={(e) => setWords(Number(e.target.value))}
                      />
                    </div>

                    <div className={styles.toggleGrid}>
                      <div>
                        <label className="fieldLabel" htmlFor="pw-sep-select">
                          Pemisah Kata
                        </label>
                        <select
                          id="pw-sep-select"
                          className="fieldSelect"
                          value={separator}
                          onChange={(e) => setSeparator(e.target.value)}
                        >
                          <option value="-">Strip (-)</option>
                          <option value="_">Underscore (_)</option>
                          <option value=".">Titik (.)</option>
                          <option value=" ">Spasi</option>
                        </select>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <label className={styles.toggleItem}>
                          <input
                            type="checkbox"
                            checked={capitalize}
                            onChange={(e) => setCapitalize(e.target.checked)}
                          />
                          Kapital Awal Kata
                        </label>
                        <label className={styles.toggleItem}>
                          <input
                            type="checkbox"
                            checked={includeNumber}
                            onChange={(e) => setIncludeNumber(e.target.checked)}
                          />
                          Tambah Angka Acak
                        </label>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className={styles.optionsCard}>
              <label className="fieldLabel" htmlFor="pw-check-input">
                Ketik password untuk dicek kekuatannya (tidak dikirim ke server)
              </label>
              <input
                id="pw-check-input"
                type="text"
                className="fieldInput"
                style={{ fontFamily: "var(--font-mono)", fontSize: "1.1rem" }}
                placeholder="Uji kekuatan password kamu di sini..."
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                autoComplete="off"
              />
            </div>
          )}
        </div>

        <aside className={styles.strengthCard} aria-label="Analisis kekuatan password">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <h2 style={{ fontWeight: 800, fontSize: "1rem" }}>Kekuatan Sandi</h2>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontWeight: 800,
                fontSize: "0.86rem",
                color: SCORE_COLORS[strength.score],
              }}
            >
              {strength.score >= 3 ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
              {strength.label}
            </span>
          </div>

          <div className={styles.meterBars}>
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className={styles.meterSeg}
                style={{
                  background:
                    activePw && idx <= strength.score
                      ? SCORE_COLORS[strength.score]
                      : undefined,
                }}
              />
            ))}
          </div>

          <div className={styles.statRow}>
            <div className={styles.statBox}>
              <div className={styles.statLabel}>Entropi</div>
              <div className={styles.statVal}>{strength.entropyBits} bit</div>
            </div>
            <div className={styles.statBox}>
              <div className={styles.statLabel}>Estimasi Tebak</div>
              <div className={styles.statVal}>{strength.crackTimeLabel}</div>
            </div>
          </div>

          {strength.warnings.length > 0 && (
            <ul className={styles.warnList}>
              {strength.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}

          <p style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--ink-muted)" }}>
            Password dibuat menggunakan <code>crypto.getRandomValues()</code> langsung di
            perangkatmu dan tidak pernah disimpan atau dikirim ke server.
          </p>
        </aside>
      </div>
    </AppShell>
  );
}
