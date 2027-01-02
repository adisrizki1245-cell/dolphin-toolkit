"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Copy, Delete, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell/AppShell";
import { useToolkit } from "@/components/ToolkitProvider";
import {
  calcDiscount,
  calcPercentChange,
  calcPercentOf,
  evaluateExpression,
  formatCalcNumber,
  type AngleMode,
} from "@/lib/calc";
import styles from "./CalculatorTool.module.css";

type CalcMode = "standard" | "scientific" | "percent";

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  }).format(value);
}

export function CalculatorTool() {
  const params = useSearchParams();
  const initialMode = (params.get("mode") as CalcMode) || "standard";
  const { calcHistory, addCalcHistory, clearCalcHistory, toast } = useToolkit();

  const [mode, setMode] = useState<CalcMode>(
    ["standard", "scientific", "percent"].includes(initialMode)
      ? initialMode
      : "standard"
  );
  const [expr, setExpr] = useState("");
  const [display, setDisplay] = useState("0");
  const [error, setError] = useState("");
  const [angleMode, setAngleMode] = useState<AngleMode>("DEG");

  // Discount & percentage inputs
  const [origPrice, setOrigPrice] = useState("250000");
  const [discountPct, setDiscountPct] = useState("20");
  const [taxPct, setTaxPct] = useState("11");
  const [pctVal, setPctVal] = useState("15");
  const [pctBase, setPctBase] = useState("500000");
  const [chgFrom, setChgFrom] = useState("100");
  const [chgTo, setChgTo] = useState("125");

  const runEval = useCallback(async () => {
    if (!expr.trim()) return;
    try {
      const value = evaluateExpression(expr, angleMode);
      const formatted = formatCalcNumber(value);
      setDisplay(formatted);
      setError("");
      await addCalcHistory({
        mode: mode === "scientific" ? "scientific" : "standard",
        expression: expr,
        result: formatted,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ekspresi tidak valid");
    }
  }, [addCalcHistory, angleMode, expr, mode]);

  const append = (token: string) => {
    setError("");
    setExpr((prev) => prev + token);
  };

  const clearAll = () => {
    setExpr("");
    setDisplay("0");
    setError("");
  };

  const backspace = () => {
    setError("");
    setExpr((prev) => prev.slice(0, -1));
  };

  // Keyboard shortcuts when not focused on an input
  useEffect(() => {
    if (mode === "percent") return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (/^[0-9.+\-*/%^()!]$/.test(e.key)) {
        e.preventDefault();
        setError("");
        setExpr((prev) => prev + e.key);
      } else if (e.key === "Enter" || e.key === "=") {
        e.preventDefault();
        runEval();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
      } else if (e.key === "Escape") {
        clearAll();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, runEval]);

  const copyResult = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(`Disalin: ${text}`, "success");
    } catch {
      toast("Tidak bisa menyalin ke clipboard", "error");
    }
  };

  const discountOut = (() => {
    try {
      return calcDiscount(Number(origPrice) || 0, Number(discountPct) || 0, Number(taxPct) || 0);
    } catch {
      return null;
    }
  })();

  const percentOfOut = calcPercentOf(Number(pctVal) || 0, Number(pctBase) || 0);
  const percentChangeOut = (() => {
    try {
      return calcPercentChange(Number(chgFrom), Number(chgTo));
    } catch {
      return null;
    }
  })();

  return (
    <AppShell activeTool="calculator">
      <div className={styles.layout}>
        <div className={styles.mainPanel}>
          <div className="tabBar" role="tablist" aria-label="Mode kalkulator">
            <button
              id="calc-tab-standard"
              type="button"
              role="tab"
              aria-selected={mode === "standard"}
              className={`tabBtn ${mode === "standard" ? "tabBtnActive" : ""}`}
              onClick={() => setMode("standard")}
            >
              Standar
            </button>
            <button
              id="calc-tab-scientific"
              type="button"
              role="tab"
              aria-selected={mode === "scientific"}
              className={`tabBtn ${mode === "scientific" ? "tabBtnActive" : ""}`}
              onClick={() => setMode("scientific")}
            >
              Ilmiah
            </button>
            <button
              id="calc-tab-percent"
              type="button"
              role="tab"
              aria-selected={mode === "percent"}
              className={`tabBtn ${mode === "percent" ? "tabBtnActive" : ""}`}
              onClick={() => setMode("percent")}
            >
              Persen &amp; Diskon
            </button>
          </div>

          {mode !== "percent" ? (
            <>
              <div className={styles.displayCard}>
                <div className={styles.angleRow}>
                  <button
                    type="button"
                    className={styles.angleToggle}
                    onClick={() => setAngleMode((m) => (m === "DEG" ? "RAD" : "DEG"))}
                  >
                    Sudut: {angleMode}
                  </button>
                  <button
                    type="button"
                    className={styles.angleToggle}
                    onClick={() => copyResult(display)}
                    aria-label="Salin hasil"
                  >
                    <Copy size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                    Salin
                  </button>
                </div>

                <input
                  id="calc-expression-input"
                  type="text"
                  className={styles.exprInput}
                  placeholder="Ketik ekspresi, mis. (12 + 8) * 3"
                  value={expr}
                  onChange={(e) => {
                    setError("");
                    setExpr(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      runEval();
                    }
                  }}
                />
                <div id="calc-result-display" className={styles.resultValue}>
                  {display}
                </div>
                {error && <div className={styles.errorMsg}>{error}</div>}
              </div>

              {mode === "scientific" && (
                <div className={styles.sciGrid}>
                  {[
                    ["sin(", "sin"],
                    ["cos(", "cos"],
                    ["tan(", "tan"],
                    ["sqrt(", "√"],
                    ["^", "xʸ"],
                    ["log(", "log"],
                    ["ln(", "ln"],
                    ["pi", "π"],
                    ["e", "e"],
                    ["!", "n!"],
                  ].map(([val, label]) => (
                    <button
                      key={label}
                      type="button"
                      className={`${styles.keyBtn} ${styles.keySci}`}
                      onClick={() => append(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}

              <div className={styles.keypad}>
                <button type="button" className={`${styles.keyBtn} ${styles.keyClear}`} onClick={clearAll}>
                  C
                </button>
                <button type="button" className={`${styles.keyBtn} ${styles.keyOp}`} onClick={() => append("(")}>
                  (
                </button>
                <button type="button" className={`${styles.keyBtn} ${styles.keyOp}`} onClick={() => append(")")}>
                  )
                </button>
                <button type="button" className={`${styles.keyBtn} ${styles.keyOp}`} onClick={backspace} aria-label="Hapus satu karakter">
                  <Delete size={20} style={{ verticalAlign: "middle" }} />
                </button>

                {["7", "8", "9"].map((n) => (
                  <button key={n} type="button" className={styles.keyBtn} onClick={() => append(n)}>
                    {n}
                  </button>
                ))}
                <button type="button" className={`${styles.keyBtn} ${styles.keyOp}`} onClick={() => append("/")}>
                  ÷
                </button>

                {["4", "5", "6"].map((n) => (
                  <button key={n} type="button" className={styles.keyBtn} onClick={() => append(n)}>
                    {n}
                  </button>
                ))}
                <button type="button" className={`${styles.keyBtn} ${styles.keyOp}`} onClick={() => append("*")}>
                  ×
                </button>

                {["1", "2", "3"].map((n) => (
                  <button key={n} type="button" className={styles.keyBtn} onClick={() => append(n)}>
                    {n}
                  </button>
                ))}
                <button type="button" className={`${styles.keyBtn} ${styles.keyOp}`} onClick={() => append("-")}>
                  −
                </button>

                <button type="button" className={styles.keyBtn} onClick={() => append("0")}>
                  0
                </button>
                <button type="button" className={styles.keyBtn} onClick={() => append(".")}>
                  .
                </button>
                <button type="button" className={`${styles.keyBtn} ${styles.keyOp}`} onClick={() => append("+")}>
                  +
                </button>
                <button
                  type="button"
                  className={`${styles.keyBtn} ${styles.keyOp}`}
                  onClick={() => append("%")}
                  title="Modulo"
                >
                  mod
                </button>

                <button
                  id="calc-equals-btn"
                  type="button"
                  className={`${styles.keyBtn} ${styles.keyEquals}`}
                  onClick={runEval}
                  style={{ gridColumn: "span 4" }}
                >
                  = Hitung
                </button>
              </div>
            </>
          ) : (
            <div className={styles.percentGrid}>
              <div className={styles.percentCard}>
                <h2 className={styles.percentTitle}>Kalkulator Diskon &amp; Pajak</h2>
                <div className={styles.formRow}>
                  <div>
                    <label className="fieldLabel" htmlFor="disc-price">Harga Awal</label>
                    <input id="disc-price" type="number" className="fieldInput" value={origPrice} onChange={(e) => setOrigPrice(e.target.value)} />
                  </div>
                  <div>
                    <label className="fieldLabel" htmlFor="disc-pct">Diskon (%)</label>
                    <input id="disc-pct" type="number" className="fieldInput" value={discountPct} onChange={(e) => setDiscountPct(e.target.value)} />
                  </div>
                  <div>
                    <label className="fieldLabel" htmlFor="disc-tax">Pajak / PPN (%)</label>
                    <input id="disc-tax" type="number" className="fieldInput" value={taxPct} onChange={(e) => setTaxPct(e.target.value)} />
                  </div>
                </div>
                {discountOut ? (
                  <div className={styles.percentOutput}>
                    <div>
                      <div className={styles.outLabel}>Hemat</div>
                      <div className={styles.outValue}>Rp {formatRupiah(discountOut.saved)}</div>
                    </div>
                    <div>
                      <div className={styles.outLabel}>Pajak</div>
                      <div className={styles.outValue}>Rp {formatRupiah(discountOut.tax)}</div>
                    </div>
                    <div>
                      <div className={styles.outLabel}>Harga Akhir</div>
                      <div className={styles.outValue} style={{ color: "var(--accent-blue-bright)" }}>
                        Rp {formatRupiah(discountOut.finalPrice)}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p style={{ color: "var(--danger)", fontWeight: 700, fontSize: "0.86rem" }}>
                    Nilai tidak boleh negatif.
                  </p>
                )}
              </div>

              <div className={styles.percentCard}>
                <h2 className={styles.percentTitle}>Berapa X% dari Y?</h2>
                <div className={styles.formRow}>
                  <div>
                    <label className="fieldLabel" htmlFor="pct-x">Persen (%)</label>
                    <input id="pct-x" type="number" className="fieldInput" value={pctVal} onChange={(e) => setPctVal(e.target.value)} />
                  </div>
                  <div>
                    <label className="fieldLabel" htmlFor="pct-y">Dari Angka</label>
                    <input id="pct-y" type="number" className="fieldInput" value={pctBase} onChange={(e) => setPctBase(e.target.value)} />
                  </div>
                </div>
                <div className={styles.percentOutput}>
                  <div>
                    <div className={styles.outLabel}>Hasil</div>
                    <div className={styles.outValue} style={{ color: "var(--accent-blue-bright)" }}>
                      {formatRupiah(percentOfOut)}
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.percentCard}>
                <h2 className={styles.percentTitle}>Kenaikan / Penurunan Persen</h2>
                <div className={styles.formRow}>
                  <div>
                    <label className="fieldLabel" htmlFor="chg-from">Nilai Awal</label>
                    <input id="chg-from" type="number" className="fieldInput" value={chgFrom} onChange={(e) => setChgFrom(e.target.value)} />
                  </div>
                  <div>
                    <label className="fieldLabel" htmlFor="chg-to">Nilai Akhir</label>
                    <input id="chg-to" type="number" className="fieldInput" value={chgTo} onChange={(e) => setChgTo(e.target.value)} />
                  </div>
                </div>
                <div className={styles.percentOutput}>
                  <div>
                    <div className={styles.outLabel}>Perubahan</div>
                    <div className={styles.outValue} style={{ color: "var(--accent-blue-bright)" }}>
                      {percentChangeOut === null
                        ? "Nilai awal tidak boleh 0"
                        : `${percentChangeOut >= 0 ? "+" : ""}${percentChangeOut.toFixed(2)}%`}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className={styles.historyPanel} aria-label="Riwayat perhitungan">
          <div className={styles.historyHead}>
            <h2 className={styles.historyTitle}>Riwayat</h2>
            {calcHistory.length > 0 && (
              <button
                type="button"
                className="btnGhost"
                style={{ padding: "4px 8px", fontSize: "0.78rem" }}
                onClick={clearCalcHistory}
              >
                <Trash2 size={14} />
                Bersihkan
              </button>
            )}
          </div>

          <div className={styles.historyList}>
            {calcHistory.length === 0 ? (
              <p
                style={{
                  fontSize: "0.84rem",
                  color: "var(--ink-muted)",
                  fontWeight: 600,
                  padding: "16px 4px",
                }}
              >
                Belum ada riwayat. Klik <strong>= Hitung</strong> untuk menyimpan perhitungan.
              </p>
            ) : (
              calcHistory.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={styles.historyItem}
                  onClick={() => {
                    setMode(item.mode === "scientific" ? "scientific" : "standard");
                    setExpr(item.result);
                    setDisplay(item.result);
                  }}
                >
                  <div className={styles.historyExpr}>{item.expression}</div>
                  <div className={styles.historyRes}>= {item.result}</div>
                </button>
              ))
            )}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
