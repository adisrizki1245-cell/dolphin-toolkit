"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { BookmarkPlus, Copy, Download, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell/AppShell";
import { useToolkit } from "@/components/ToolkitProvider";
import { triggerBlobDownload } from "@/lib/pdf";
import styles from "./QrTool.module.css";

type QrType = "text" | "wifi" | "email" | "whatsapp";
type EcLevel = "L" | "M" | "Q" | "H";

function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = hexLuminance(hex1);
  const l2 = hexLuminance(hex2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function QrTool() {
  const params = useSearchParams();
  const initialType = (params.get("type") as QrType) || "text";
  const { presets, addPreset, deletePreset, toast } = useToolkit();

  const [type, setType] = useState<QrType>(
    ["text", "wifi", "email", "whatsapp"].includes(initialType) ? initialType : "text"
  );

  // Content fields
  const [textValue, setTextValue] = useState("https://dolphin-toolkit.local");
  const [wifiSsid, setWifiSsid] = useState("");
  const [wifiPass, setWifiPass] = useState("");
  const [wifiEnc, setWifiEnc] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [emailTo, setEmailTo] = useState("");
  const [emailSubj, setEmailSubj] = useState("");
  const [waPhone, setWaPhone] = useState("");
  const [waMsg, setWaMsg] = useState("");

  // Style fields
  const [fgColor, setFgColor] = useState("#0f172a");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [size, setSize] = useState(512);
  const [ecLevel, setEcLevel] = useState<EcLevel>("M");

  const [dataUrl, setDataUrl] = useState<string>("");
  const [svgString, setSvgString] = useState<string>("");
  const [genError, setGenError] = useState("");

  const payload = useMemo(() => {
    switch (type) {
      case "text":
        return textValue.trim();
      case "wifi": {
        if (!wifiSsid.trim()) return "";
        const esc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
        return `WIFI:T:${wifiEnc};S:${esc(wifiSsid.trim())};P:${
          wifiEnc === "nopass" ? "" : esc(wifiPass)
        };;`;
      }
      case "email": {
        if (!emailTo.trim()) return "";
        const q = emailSubj.trim() ? `?subject=${encodeURIComponent(emailSubj.trim())}` : "";
        return `mailto:${emailTo.trim()}${q}`;
      }
      case "whatsapp": {
        const digits = waPhone.replace(/[^0-9]/g, "");
        if (!digits) return "";
        const q = waMsg.trim() ? `?text=${encodeURIComponent(waMsg.trim())}` : "";
        return `https://wa.me/${digits}${q}`;
      }
    }
  }, [emailSubj, emailTo, textValue, type, waMsg, waPhone, wifiEnc, wifiPass, wifiSsid]);

  const lowContrast = useMemo(() => contrastRatio(fgColor, bgColor) < 3, [bgColor, fgColor]);

  useEffect(() => {
    let active = true;
    if (!payload) return;

    (async () => {
      try {
        const [pngUrl, svg] = await Promise.all([
          QRCode.toDataURL(payload, {
            width: size,
            margin: 2,
            errorCorrectionLevel: ecLevel,
            color: { dark: fgColor, light: bgColor },
          }),
          QRCode.toString(payload, {
            type: "svg",
            margin: 2,
            errorCorrectionLevel: ecLevel,
            color: { dark: fgColor, light: bgColor },
          }),
        ]);
        if (!active) return;
        setDataUrl(pngUrl);
        setSvgString(svg);
        setGenError("");
      } catch (err) {
        if (!active) return;
        setGenError(err instanceof Error ? err.message : "Gagal membuat QR Code");
      }
    })();

    return () => {
      active = false;
    };
  }, [bgColor, ecLevel, fgColor, payload, size]);

  const effectiveDataUrl = payload ? dataUrl : "";
  const effectiveSvg = payload ? svgString : "";
  const effectiveError = payload ? genError : "";

  const qrPresets = useMemo(() => presets.filter((p) => p.kind === "qr"), [presets]);

  const downloadPng = () => {
    if (!effectiveDataUrl) return;
    const a = document.createElement("a");
    a.href = effectiveDataUrl;
    a.download = `dolphin-qr-${type}.png`;
    a.click();
    toast("QR Code PNG diunduh!", "success");
  };

  const downloadSvg = () => {
    if (!effectiveSvg) return;
    triggerBlobDownload(
      new Blob([effectiveSvg], { type: "image/svg+xml" }),
      `dolphin-qr-${type}.svg`
    );
    toast("QR Code SVG diunduh!", "success");
  };

  const copyPng = async () => {
    if (!effectiveDataUrl) return;
    try {
      const res = await fetch(effectiveDataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast("Gambar QR disalin ke clipboard!", "success");
    } catch {
      await navigator.clipboard.writeText(payload).catch(() => {});
      toast("Teks QR disalin (browser tidak mendukung salin gambar)", "info");
    }
  };

  const saveStylePreset = async () => {
    const label = `${type.toUpperCase()} · ${fgColor}`;
    await addPreset({
      kind: "qr",
      label,
      payload: { type, fgColor, bgColor, size, ecLevel },
    });
    toast("Preset tampilan QR disimpan!", "success");
  };

  return (
    <AppShell activeTool="qr">
      <div className={styles.layout}>
        <div className={styles.formPanel}>
          <div className="tabBar" role="tablist" aria-label="Jenis konten QR Code">
            {(
              [
                ["text", "Teks / URL"],
                ["wifi", "Wi-Fi"],
                ["email", "Email"],
                ["whatsapp", "WhatsApp"],
              ] as Array<[QrType, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                id={`qr-tab-${k}`}
                type="button"
                role="tab"
                aria-selected={type === k}
                className={`tabBtn ${type === k ? "tabBtnActive" : ""}`}
                onClick={() => setType(k)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className={styles.card}>
            {type === "text" && (
              <div>
                <label className="fieldLabel" htmlFor="qr-text-input">
                  Tautan atau teks
                </label>
                <textarea
                  id="qr-text-input"
                  className="fieldTextarea"
                  rows={4}
                  placeholder="https://contoh.com atau teks apa saja"
                  value={textValue}
                  onChange={(e) => setTextValue(e.target.value)}
                />
              </div>
            )}

            {type === "wifi" && (
              <>
                <div>
                  <label className="fieldLabel" htmlFor="qr-wifi-ssid">
                    Nama Jaringan (SSID)
                  </label>
                  <input
                    id="qr-wifi-ssid"
                    type="text"
                    className="fieldInput"
                    placeholder="Contoh: WiFi-Rumah"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                  />
                </div>
                <div className={styles.row2}>
                  <div>
                    <label className="fieldLabel" htmlFor="qr-wifi-enc">
                      Keamanan
                    </label>
                    <select
                      id="qr-wifi-enc"
                      className="fieldSelect"
                      value={wifiEnc}
                      onChange={(e) => setWifiEnc(e.target.value as "WPA" | "WEP" | "nopass")}
                    >
                      <option value="WPA">WPA / WPA2 / WPA3</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">Tanpa Password</option>
                    </select>
                  </div>
                  {wifiEnc !== "nopass" && (
                    <div>
                      <label className="fieldLabel" htmlFor="qr-wifi-pass">
                        Password Wi-Fi
                      </label>
                      <input
                        id="qr-wifi-pass"
                        type="text"
                        className="fieldInput"
                        placeholder="Password jaringan"
                        value={wifiPass}
                        onChange={(e) => setWifiPass(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              </>
            )}

            {type === "email" && (
              <>
                <div>
                  <label className="fieldLabel" htmlFor="qr-email-to">
                    Alamat Email Tujuan
                  </label>
                  <input
                    id="qr-email-to"
                    type="email"
                    className="fieldInput"
                    placeholder="halo@contoh.com"
                    value={emailTo}
                    onChange={(e) => setEmailTo(e.target.value)}
                  />
                </div>
                <div>
                  <label className="fieldLabel" htmlFor="qr-email-subj">
                    Subjek (opsional)
                  </label>
                  <input
                    id="qr-email-subj"
                    type="text"
                    className="fieldInput"
                    placeholder="Pertanyaan tentang..."
                    value={emailSubj}
                    onChange={(e) => setEmailSubj(e.target.value)}
                  />
                </div>
              </>
            )}

            {type === "whatsapp" && (
              <>
                <div>
                  <label className="fieldLabel" htmlFor="qr-wa-phone">
                    Nomor WhatsApp (kode negara, mis. 6281234567890)
                  </label>
                  <input
                    id="qr-wa-phone"
                    type="tel"
                    className="fieldInput"
                    placeholder="6281234567890"
                    value={waPhone}
                    onChange={(e) => setWaPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="fieldLabel" htmlFor="qr-wa-msg">
                    Pesan Awal (opsional)
                  </label>
                  <input
                    id="qr-wa-msg"
                    type="text"
                    className="fieldInput"
                    placeholder="Halo, saya mau bertanya..."
                    value={waMsg}
                    onChange={(e) => setWaMsg(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>

          <div className={styles.card}>
            <div className={styles.row2}>
              <div>
                <label className="fieldLabel" htmlFor="qr-fg-color">
                  Warna QR
                </label>
                <div className={styles.colorField}>
                  <input
                    id="qr-fg-color"
                    type="color"
                    className={styles.colorPicker}
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                  />
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: "0.88rem" }}>
                    {fgColor.toUpperCase()}
                  </span>
                </div>
              </div>

              <div>
                <label className="fieldLabel" htmlFor="qr-bg-color">
                  Warna Latar
                </label>
                <div className={styles.colorField}>
                  <input
                    id="qr-bg-color"
                    type="color"
                    className={styles.colorPicker}
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                  />
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: "0.88rem" }}>
                    {bgColor.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            {lowContrast && (
              <div className={styles.contrastWarn}>
                Kontras warna cukup rendah — QR mungkin sulit dipindai oleh sebagian kamera ponsel.
              </div>
            )}

            <div className={styles.row2}>
              <div>
                <label className="fieldLabel" htmlFor="qr-size-select">
                  Ukuran PNG
                </label>
                <select
                  id="qr-size-select"
                  className="fieldSelect"
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                >
                  <option value={256}>256 × 256 px</option>
                  <option value={512}>512 × 512 px</option>
                  <option value={1024}>1024 × 1024 px (Cetak)</option>
                </select>
              </div>
              <div>
                <label className="fieldLabel" htmlFor="qr-ec-select">
                  Koreksi Error
                </label>
                <select
                  id="qr-ec-select"
                  className="fieldSelect"
                  value={ecLevel}
                  onChange={(e) => setEcLevel(e.target.value as EcLevel)}
                >
                  <option value="L">L (7% · Ringkas)</option>
                  <option value="M">M (15% · Standar)</option>
                  <option value="Q">Q (25% · Tangguh)</option>
                  <option value="H">H (30% · Maksimal)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <aside className={styles.previewCard} aria-label="Pratinjau QR Code">
          <div className={styles.canvasFrame}>
            {effectiveError ? (
              <p style={{ color: "var(--danger)", fontWeight: 700, fontSize: "0.86rem", textAlign: "center" }}>
                {effectiveError}
              </p>
            ) : effectiveDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={effectiveDataUrl} alt="Pratinjau QR Code" className={styles.previewImg} />
            ) : (
              <p style={{ color: "var(--ink-muted)", fontWeight: 700, fontSize: "0.88rem", textAlign: "center" }}>
                Isi konten di sebelah kiri untuk membuat QR Code.
              </p>
            )}
          </div>

          <div className={styles.actionGrid}>
            <button
              id="qr-download-png"
              type="button"
              className="btnPrimary"
              onClick={downloadPng}
              disabled={!effectiveDataUrl}
            >
              <Download size={16} />
              Unduh PNG
            </button>
            <button
              id="qr-download-svg"
              type="button"
              className="btnSecondary"
              onClick={downloadSvg}
              disabled={!effectiveSvg}
            >
              <Download size={16} />
              Unduh SVG
            </button>
            <button
              type="button"
              className="btnGhost"
              onClick={copyPng}
              disabled={!effectiveDataUrl}
            >
              <Copy size={15} />
              Salin
            </button>
            <button type="button" className="btnGhost" onClick={saveStylePreset}>
              <BookmarkPlus size={15} />
              Simpan Gaya
            </button>
          </div>

          {qrPresets.length > 0 && (
            <div className={styles.presetsBox}>
              <span className="fieldLabel" style={{ marginBottom: 0 }}>
                Preset Gaya Tersimpan
              </span>
              {qrPresets.map((p) => (
                <div key={p.id} className={styles.presetItem}>
                  <button
                    type="button"
                    style={{ border: "none", background: "transparent", fontWeight: 800, textAlign: "left" }}
                    onClick={() => {
                      if (typeof p.payload.fgColor === "string") setFgColor(p.payload.fgColor);
                      if (typeof p.payload.bgColor === "string") setBgColor(p.payload.bgColor);
                      if (typeof p.payload.size === "number") setSize(p.payload.size);
                      if (typeof p.payload.ecLevel === "string")
                        setEcLevel(p.payload.ecLevel as EcLevel);
                    }}
                  >
                    {p.label}
                  </button>
                  <button
                    type="button"
                    style={{ border: "none", background: "transparent", color: "var(--danger)", display: "inline-flex" }}
                    onClick={() => deletePreset(p.id)}
                    aria-label="Hapus preset QR"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </AppShell>
  );
}
