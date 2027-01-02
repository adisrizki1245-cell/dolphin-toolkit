"use client";

import React, { useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Download,
  FileArchive,
  FileText,
  ImagePlus,
  RotateCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { AppShell } from "@/components/AppShell/AppShell";
import { useToolkit } from "@/components/ToolkitProvider";
import {
  bundleImagesToZip,
  getPdfPageCount,
  imagesToPdf,
  mergePdfs,
  renderPdfToImages,
  rotatePdf,
  splitPdf,
  textToPdf,
  triggerBlobDownload,
  triggerBytesDownload,
  type PdfOrientation,
  type PdfPageSizeKey,
  type RenderedPdfPage,
} from "@/lib/pdf";
import styles from "./PdfTool.module.css";

type PdfTab = "img-to-pdf" | "pdf-to-img" | "text-to-pdf" | "merge" | "split" | "rotate";

interface QueuedImage {
  id: string;
  file: File;
  previewUrl: string;
}

interface QueuedPdf {
  id: string;
  file: File;
  pageCount: number | null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PdfTool() {
  const params = useSearchParams();
  const initialTab = (params.get("tab") as PdfTab) || "img-to-pdf";
  const { presets, addPreset, deletePreset, toast } = useToolkit();

  const [tab, setTab] = useState<PdfTab>(
    ["img-to-pdf", "pdf-to-img", "text-to-pdf", "merge", "split", "rotate"].includes(
      initialTab
    )
      ? initialTab
      : "img-to-pdf"
  );
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  // 1) Image -> PDF state
  const [images, setImages] = useState<QueuedImage[]>([]);
  const [imgPageSize, setImgPageSize] = useState<PdfPageSizeKey>("a4");
  const [imgOrientation, setImgOrientation] = useState<PdfOrientation>("portrait");
  const [imgMargin, setImgMargin] = useState(24);
  const imgInputRef = useRef<HTMLInputElement>(null);

  // 2) PDF -> Image state
  const [pdfImgFile, setPdfImgFile] = useState<File | null>(null);
  const [pdfImgPages, setPdfImgPages] = useState<number | null>(null);
  const [imgFormat, setImgFormat] = useState<"png" | "jpeg">("png");
  const [renderScale, setRenderScale] = useState(1.5);
  const [renderRange, setRenderRange] = useState("");
  const [renderedPages, setRenderedPages] = useState<RenderedPdfPage[]>([]);
  const [renderProgress, setRenderProgress] = useState({ done: 0, total: 0 });
  const pdfImgInputRef = useRef<HTMLInputElement>(null);

  // 3) Text / Markdown -> PDF state
  const [docTitle, setDocTitle] = useState("Dokumen Dolphin Toolkit");
  const [docText, setDocText] = useState(
    "# Ringkasan Cepat\nTulis atau tempel teks maupun Markdown sederhana di sini.\n\n## Poin Utama\n- Mendukung judul dengan # / ## / ###\n- Mendukung daftar poin menggunakan tanda -\n- Diproses 100% lokal di browser tanpa upload server"
  );
  const [docSize, setDocSize] = useState<"a4" | "letter">("a4");
  const [docFontSize, setDocFontSize] = useState(12);
  const [docMargin, setDocMargin] = useState(48);

  // 4) Merge state
  const [mergeFiles, setMergeFiles] = useState<QueuedPdf[]>([]);
  const mergeInputRef = useRef<HTMLInputElement>(null);

  // 5) Split state
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [splitCount, setSplitCount] = useState<number | null>(null);
  const [splitRange, setSplitRange] = useState("1");
  const splitInputRef = useRef<HTMLInputElement>(null);

  // 6) Rotate state
  const [rotateFile, setRotateFile] = useState<File | null>(null);
  const [rotateCount, setRotateCount] = useState<number | null>(null);
  const [rotateAngle, setRotateAngle] = useState<90 | 180 | 270>(90);
  const [rotateRange, setRotateRange] = useState("");
  const rotateInputRef = useRef<HTMLInputElement>(null);

  const pdfPresets = useMemo(() => presets.filter((p) => p.kind === "pdf"), [presets]);

  // --- Helpers for Image -> PDF ---
  const addImages = (fileList: FileList | File[]) => {
    const valid = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (valid.length === 0) {
      toast("Pilih file gambar (PNG, JPG, atau WebP)", "error");
      return;
    }
    const items: QueuedImage[] = valid.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...items]);
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    setImages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeImage = (id: string) => {
    setImages((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearImages = () => {
    images.forEach((i) => URL.revokeObjectURL(i.previewUrl));
    setImages([]);
  };

  const handleImagesToPdf = async () => {
    if (images.length === 0) return;
    setBusy(true);
    try {
      const inputs = await Promise.all(
        images.map(async (item) => ({
          name: item.file.name,
          type: item.file.type,
          bytes: new Uint8Array(await item.file.arrayBuffer()),
        }))
      );
      const pdfBytes = await imagesToPdf(inputs, {
        pageSize: imgPageSize,
        orientation: imgOrientation,
        marginPt: imgMargin,
      });
      triggerBytesDownload(pdfBytes, "dolphin-images.pdf");
      toast(`${images.length} gambar berhasil diubah menjadi PDF!`, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal membuat PDF", "error");
    } finally {
      setBusy(false);
    }
  };

  const savePdfPreset = async () => {
    const label = `Img→PDF · ${imgPageSize.toUpperCase()} ${imgOrientation}`;
    await addPreset({
      kind: "pdf",
      label,
      payload: { imgPageSize, imgOrientation, imgMargin },
    });
    toast("Preset halaman PDF disimpan!", "success");
  };

  // --- Helpers for PDF -> Image ---
  const selectPdfForRender = async (file: File | undefined) => {
    if (!file) return;
    setPdfImgFile(file);
    setRenderedPages([]);
    setRenderProgress({ done: 0, total: 0 });
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const count = await getPdfPageCount(bytes);
      setPdfImgPages(count);
      setRenderRange("");
    } catch (err) {
      setPdfImgPages(null);
      toast(err instanceof Error ? err.message : "Gagal membaca PDF", "error");
    }
  };

  const handleRenderPdfToImages = async () => {
    if (!pdfImgFile) return;
    setBusy(true);
    setRenderedPages([]);
    try {
      const bytes = new Uint8Array(await pdfImgFile.arrayBuffer());
      const pages = await renderPdfToImages(bytes, {
        format: imgFormat,
        scale: renderScale,
        rangeSpec: renderRange,
        onProgress: (done, total) => setRenderProgress({ done, total }),
      });
      setRenderedPages(pages);
      toast(`${pages.length} halaman berhasil dikonversi ke ${imgFormat.toUpperCase()}!`, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal mengonversi PDF ke gambar", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadZip = async () => {
    if (renderedPages.length === 0 || !pdfImgFile) return;
    setBusy(true);
    try {
      const base = pdfImgFile.name.replace(/\.pdf$/i, "") || "dolphin-pdf";
      const zipBlob = await bundleImagesToZip(renderedPages, base, imgFormat);
      triggerBlobDownload(zipBlob, `${base}-images.zip`);
      toast("ZIP gambar berhasil diunduh!", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal membuat ZIP", "error");
    } finally {
      setBusy(false);
    }
  };

  // --- Helper for Text -> PDF ---
  const handleTextToPdf = async () => {
    setBusy(true);
    try {
      const bytes = await textToPdf(docText, {
        title: docTitle,
        pageSize: docSize,
        marginPt: docMargin,
        fontSize: docFontSize,
      });
      const safe = docTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      triggerBytesDownload(bytes, `${safe || "dokumen"}.pdf`);
      toast("Dokumen PDF berhasil diunduh!", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal membuat PDF", "error");
    } finally {
      setBusy(false);
    }
  };

  // --- Helpers for Merge ---
  const addMergeFiles = async (fileList: FileList | File[]) => {
    const valid = Array.from(fileList).filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (valid.length === 0) {
      toast("Pilih file berekstensi .pdf", "error");
      return;
    }
    const items: QueuedPdf[] = [];
    for (const file of valid) {
      let pageCount: number | null = null;
      try {
        pageCount = await getPdfPageCount(new Uint8Array(await file.arrayBuffer()));
      } catch {
        pageCount = null;
      }
      items.push({ id: `${file.name}-${Date.now()}-${Math.random()}`, file, pageCount });
    }
    setMergeFiles((prev) => [...prev, ...items]);
  };

  const moveMergeFile = (idx: number, dir: -1 | 1) => {
    setMergeFiles((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleMerge = async () => {
    if (mergeFiles.length < 2) return;
    setBusy(true);
    try {
      const buffers = await Promise.all(
        mergeFiles.map(async (f) => new Uint8Array(await f.file.arrayBuffer()))
      );
      const merged = await mergePdfs(buffers);
      triggerBytesDownload(merged, "dolphin-merged.pdf");
      toast("File PDF berhasil digabungkan!", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal menggabungkan PDF", "error");
    } finally {
      setBusy(false);
    }
  };

  // --- Helpers for Split ---
  const selectSplitFile = async (file: File | undefined) => {
    if (!file) return;
    setSplitFile(file);
    try {
      const count = await getPdfPageCount(new Uint8Array(await file.arrayBuffer()));
      setSplitCount(count);
      setSplitRange(count >= 2 ? `1-${Math.min(2, count)}` : "1");
    } catch (err) {
      setSplitCount(null);
      toast(err instanceof Error ? err.message : "Gagal membaca PDF", "error");
    }
  };

  const handleSplit = async () => {
    if (!splitFile) return;
    setBusy(true);
    try {
      const out = await splitPdf(new Uint8Array(await splitFile.arrayBuffer()), splitRange);
      const base = splitFile.name.replace(/\.pdf$/i, "") || "dokumen";
      triggerBytesDownload(out, `${base}-ekstrak.pdf`);
      toast("Halaman PDF berhasil diekstrak!", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal memisahkan PDF", "error");
    } finally {
      setBusy(false);
    }
  };

  // --- Helpers for Rotate ---
  const selectRotateFile = async (file: File | undefined) => {
    if (!file) return;
    setRotateFile(file);
    try {
      const count = await getPdfPageCount(new Uint8Array(await file.arrayBuffer()));
      setRotateCount(count);
      setRotateRange("");
    } catch (err) {
      setRotateCount(null);
      toast(err instanceof Error ? err.message : "Gagal membaca PDF", "error");
    }
  };

  const handleRotate = async () => {
    if (!rotateFile) return;
    setBusy(true);
    try {
      const out = await rotatePdf(
        new Uint8Array(await rotateFile.arrayBuffer()),
        rotateAngle,
        rotateRange
      );
      const base = rotateFile.name.replace(/\.pdf$/i, "") || "dokumen";
      triggerBytesDownload(out, `${base}-rotated.pdf`);
      toast("Halaman PDF berhasil diputar!", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Gagal memutar PDF", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell activeTool="pdf">
      <div className="tabBar" role="tablist" aria-label="Alat PDF Converter">
        {(
          [
            ["img-to-pdf", "Gambar → PDF"],
            ["pdf-to-img", "PDF → Gambar"],
            ["text-to-pdf", "Teks → PDF"],
            ["merge", "Gabung PDF"],
            ["split", "Pisah PDF"],
            ["rotate", "Putar Halaman"],
          ] as Array<[PdfTab, string]>
        ).map(([k, label]) => (
          <button
            key={k}
            id={`pdf-tab-${k}`}
            type="button"
            role="tab"
            aria-selected={tab === k}
            className={`tabBtn ${tab === k ? "tabBtnActive" : ""}`}
            onClick={() => setTab(k)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. Gambar -> PDF */}
      {tab === "img-to-pdf" && (
        <div className={styles.panel}>
          <div>
            <div
              className={`${styles.dropZone} ${dragging ? styles.dropZoneActive : ""}`}
              onClick={() => imgInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                addImages(e.dataTransfer.files);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") imgInputRef.current?.click();
              }}
            >
              <div className={styles.dropIcon}>
                <ImagePlus size={26} />
              </div>
              <div className={styles.dropTitle}>Seret gambar ke sini atau klik untuk memilih</div>
              <div className={styles.dropSub}>
                Mendukung PNG, JPG, dan WebP · Bisa pilih banyak sekaligus
              </div>
              <input
                ref={imgInputRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  if (e.target.files) addImages(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>

            {images.length > 0 && (
              <div className={styles.itemList}>
                {images.map((item, idx) => (
                  <div key={item.id} className={styles.fileItem}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.previewUrl} alt={item.file.name} className={styles.thumb} />
                    <div className={styles.fileInfo}>
                      <div className={styles.fileName}>
                        {idx + 1}. {item.file.name}
                      </div>
                      <div className={styles.fileMeta}>{formatBytes(item.file.size)}</div>
                    </div>
                    <div className={styles.fileBtns}>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => moveImage(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Naikkan urutan"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => moveImage(idx, 1)}
                        disabled={idx === images.length - 1}
                        aria-label="Turunkan urutan"
                      >
                        <ArrowDown size={15} />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        style={{ color: "var(--danger)" }}
                        onClick={() => removeImage(item.id)}
                        aria-label="Hapus gambar"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className={styles.settingsCard}>
            <h2 className={styles.settingsTitle}>Pengaturan Halaman</h2>
            <div>
              <label className="fieldLabel" htmlFor="img-pdf-size">Ukuran Kertas</label>
              <select
                id="img-pdf-size"
                className="fieldSelect"
                value={imgPageSize}
                onChange={(e) => setImgPageSize(e.target.value as PdfPageSizeKey)}
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">Letter (216 × 279 mm)</option>
                <option value="fit">Sesuaikan Ukuran Gambar</option>
              </select>
            </div>
            {imgPageSize !== "fit" && (
              <div>
                <label className="fieldLabel" htmlFor="img-pdf-orient">Orientasi</label>
                <select
                  id="img-pdf-orient"
                  className="fieldSelect"
                  value={imgOrientation}
                  onChange={(e) => setImgOrientation(e.target.value as PdfOrientation)}
                >
                  <option value="portrait">Portrait (Tegak)</option>
                  <option value="landscape">Landscape (Mendatar)</option>
                </select>
              </div>
            )}
            <div>
              <label className="fieldLabel" htmlFor="img-pdf-margin">
                Margin ({imgMargin} pt)
              </label>
              <input
                id="img-pdf-margin"
                type="range"
                min={0}
                max={64}
                step={4}
                value={imgMargin}
                onChange={(e) => setImgMargin(Number(e.target.value))}
                style={{ width: "100%", accentColor: "var(--accent-blue)" }}
              />
            </div>

            <button
              id="pdf-convert-images-btn"
              type="button"
              className="btnPrimary"
              disabled={images.length === 0 || busy}
              onClick={handleImagesToPdf}
            >
              <Download size={16} />
              {busy ? "Memproses..." : `Buat PDF (${images.length} gambar)`}
            </button>

            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btnSecondary" style={{ flex: 1 }} onClick={savePdfPreset}>
                <BookmarkPlus size={15} />
                Simpan Preset
              </button>
              {images.length > 0 && (
                <button type="button" className="btnGhost" onClick={clearImages}>
                  Bersihkan
                </button>
              )}
            </div>

            {pdfPresets.length > 0 && (
              <div className={styles.presetRow}>
                {pdfPresets.map((p) => (
                  <span key={p.id} className={styles.presetChip}>
                    <button
                      type="button"
                      style={{ border: "none", background: "transparent", fontWeight: 800 }}
                      onClick={() => {
                        if (typeof p.payload.imgPageSize === "string")
                          setImgPageSize(p.payload.imgPageSize as PdfPageSizeKey);
                        if (typeof p.payload.imgOrientation === "string")
                          setImgOrientation(p.payload.imgOrientation as PdfOrientation);
                        if (typeof p.payload.imgMargin === "number")
                          setImgMargin(p.payload.imgMargin);
                      }}
                    >
                      {p.label}
                    </button>
                    <button
                      type="button"
                      style={{ border: "none", background: "transparent", color: "var(--danger)", display: "inline-flex" }}
                      onClick={() => deletePreset(p.id)}
                      aria-label="Hapus preset PDF"
                    >
                      <Trash2 size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* 2. PDF -> Gambar */}
      {tab === "pdf-to-img" && (
        <div className={styles.singlePanel}>
          <div className={styles.panel} style={{ marginTop: 0 }}>
            <div
              className={`${styles.dropZone} ${dragging ? styles.dropZoneActive : ""}`}
              onClick={() => pdfImgInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                selectPdfForRender(e.dataTransfer.files[0]);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") pdfImgInputRef.current?.click();
              }}
            >
              <div className={styles.dropIcon}>
                <UploadCloud size={26} />
              </div>
              <div className={styles.dropTitle}>
                {pdfImgFile ? pdfImgFile.name : "Pilih file PDF untuk diubah menjadi gambar"}
              </div>
              <div className={styles.dropSub}>
                {pdfImgFile && pdfImgPages !== null
                  ? `${pdfImgPages} halaman · ${formatBytes(pdfImgFile.size)}`
                  : "Diproses 100% lokal menggunakan PDF.js di browser"}
              </div>
              <input
                ref={pdfImgInputRef}
                type="file"
                accept="application/pdf,.pdf"
                hidden
                onChange={(e) => {
                  selectPdfForRender(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>

            <aside className={styles.settingsCard}>
              <h2 className={styles.settingsTitle}>Opsi Ekspor Gambar</h2>
              <div>
                <label className="fieldLabel" htmlFor="pdf-img-fmt">Format Output</label>
                <select
                  id="pdf-img-fmt"
                  className="fieldSelect"
                  value={imgFormat}
                  onChange={(e) => setImgFormat(e.target.value as "png" | "jpeg")}
                >
                  <option value="png">PNG (Tajam &amp; Lossless)</option>
                  <option value="jpeg">JPG (Ukuran Lebih Kecil)</option>
                </select>
              </div>
              <div>
                <label className="fieldLabel" htmlFor="pdf-img-scale">Resolusi</label>
                <select
                  id="pdf-img-scale"
                  className="fieldSelect"
                  value={renderScale}
                  onChange={(e) => setRenderScale(Number(e.target.value))}
                >
                  <option value={1}>1× (Standar / Cepat)</option>
                  <option value={1.5}>1.5× (Seimbang)</option>
                  <option value={2}>2× (Tinggi / Jelas)</option>
                  <option value={3}>3× (Ultra / Cetak)</option>
                </select>
              </div>
              <div>
                <label className="fieldLabel" htmlFor="pdf-img-range">
                  Rentang Halaman (kosongkan = semua)
                </label>
                <input
                  id="pdf-img-range"
                  type="text"
                  className="fieldInput"
                  placeholder="Contoh: 1-3, 5"
                  value={renderRange}
                  onChange={(e) => setRenderRange(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="btnPrimary"
                disabled={!pdfImgFile || busy}
                onClick={handleRenderPdfToImages}
              >
                {busy ? "Merender halaman..." : "Konversi ke Gambar"}
              </button>

              {renderProgress.total > 0 && busy && (
                <div>
                  <div className={styles.progressBar}>
                    <div
                      className={styles.progressFill}
                      style={{
                        width: `${Math.round((renderProgress.done / renderProgress.total) * 100)}%`,
                      }}
                    />
                  </div>
                  <p className={styles.fileMeta} style={{ marginTop: 4 }}>
                    {renderProgress.done} / {renderProgress.total} halaman selesai
                  </p>
                </div>
              )}

              {renderedPages.length > 0 && (
                <button
                  type="button"
                  className="btnSecondary"
                  disabled={busy}
                  onClick={handleDownloadZip}
                >
                  <FileArchive size={16} />
                  Unduh Semua (.ZIP)
                </button>
              )}
            </aside>
          </div>

          {renderedPages.length > 0 && (
            <div className={styles.renderGrid}>
              {renderedPages.map((p) => (
                <div key={p.pageNumber} className={styles.renderCard}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.dataUrl}
                    alt={`Halaman ${p.pageNumber}`}
                    className={styles.renderPreview}
                  />
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <span className={styles.fileMeta} style={{ fontWeight: 800 }}>
                      Hal. {p.pageNumber}
                    </span>
                    <button
                      type="button"
                      className="btnGhost"
                      style={{ padding: "4px 8px", fontSize: "0.78rem" }}
                      onClick={() =>
                        triggerBlobDownload(
                          p.blob,
                          `halaman-${p.pageNumber}.${imgFormat === "png" ? "png" : "jpg"}`
                        )
                      }
                    >
                      <Download size={14} />
                      Unduh
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Teks / Markdown -> PDF */}
      {tab === "text-to-pdf" && (
        <div className={styles.panel}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <label className="fieldLabel" htmlFor="txt-pdf-title">Judul Dokumen</label>
              <input
                id="txt-pdf-title"
                type="text"
                className="fieldInput"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="fieldLabel" htmlFor="txt-pdf-body">
                Isi Teks / Markdown Sederhana
              </label>
              <textarea
                id="txt-pdf-body"
                className="fieldTextarea"
                rows={12}
                value={docText}
                onChange={(e) => setDocText(e.target.value)}
              />
            </div>
          </div>

          <aside className={styles.settingsCard}>
            <h2 className={styles.settingsTitle}>Tata Letak PDF</h2>
            <div>
              <label className="fieldLabel" htmlFor="txt-pdf-size">Ukuran Kertas</label>
              <select
                id="txt-pdf-size"
                className="fieldSelect"
                value={docSize}
                onChange={(e) => setDocSize(e.target.value as "a4" | "letter")}
              >
                <option value="a4">A4</option>
                <option value="letter">Letter</option>
              </select>
            </div>
            <div>
              <label className="fieldLabel" htmlFor="txt-pdf-font">
                Ukuran Font ({docFontSize} pt)
              </label>
              <input
                id="txt-pdf-font"
                type="range"
                min={9}
                max={16}
                value={docFontSize}
                onChange={(e) => setDocFontSize(Number(e.target.value))}
                style={{ width: "100%", accentColor: "var(--accent-blue)" }}
              />
            </div>
            <div>
              <label className="fieldLabel" htmlFor="txt-pdf-margin">
                Margin ({docMargin} pt)
              </label>
              <input
                id="txt-pdf-margin"
                type="range"
                min={28}
                max={84}
                step={4}
                value={docMargin}
                onChange={(e) => setDocMargin(Number(e.target.value))}
                style={{ width: "100%", accentColor: "var(--accent-blue)" }}
              />
            </div>
            <button
              id="pdf-export-text-btn"
              type="button"
              className="btnPrimary"
              disabled={busy}
              onClick={handleTextToPdf}
            >
              <Download size={16} />
              {busy ? "Membuat PDF..." : "Unduh PDF"}
            </button>
          </aside>
        </div>
      )}

      {/* 4. Gabung PDF */}
      {tab === "merge" && (
        <div className={styles.panel}>
          <div>
            <div
              className={styles.dropZone}
              onClick={() => mergeInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                addMergeFiles(e.dataTransfer.files);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") mergeInputRef.current?.click();
              }}
            >
              <div className={styles.dropIcon}>
                <FileText size={26} />
              </div>
              <div className={styles.dropTitle}>Tambahkan 2 atau lebih file PDF</div>
              <div className={styles.dropSub}>Urutkan posisi file lalu gabungkan menjadi satu PDF</div>
              <input
                ref={mergeInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                hidden
                onChange={(e) => {
                  if (e.target.files) addMergeFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>

            {mergeFiles.length > 0 && (
              <div className={styles.itemList}>
                {mergeFiles.map((f, idx) => (
                  <div key={f.id} className={styles.fileItem}>
                    <div className={styles.fileInfo}>
                      <div className={styles.fileName}>
                        {idx + 1}. {f.file.name}
                      </div>
                      <div className={styles.fileMeta}>
                        {f.pageCount !== null ? `${f.pageCount} halaman` : "PDF"} ·{" "}
                        {formatBytes(f.file.size)}
                      </div>
                    </div>
                    <div className={styles.fileBtns}>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => moveMergeFile(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Naikkan"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        onClick={() => moveMergeFile(idx, 1)}
                        disabled={idx === mergeFiles.length - 1}
                        aria-label="Turunkan"
                      >
                        <ArrowDown size={15} />
                      </button>
                      <button
                        type="button"
                        className={styles.iconBtn}
                        style={{ color: "var(--danger)" }}
                        onClick={() => setMergeFiles((p) => p.filter((x) => x.id !== f.id))}
                        aria-label="Hapus"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className={styles.settingsCard}>
            <h2 className={styles.settingsTitle}>Ringkasan Gabungan</h2>
            <p className={styles.dropSub}>
              Total file: <strong>{mergeFiles.length}</strong>
              <br />
              Total halaman:{" "}
              <strong>
                {mergeFiles.reduce((sum, f) => sum + (f.pageCount ?? 0), 0)}
              </strong>
            </p>
            <button
              type="button"
              className="btnPrimary"
              disabled={mergeFiles.length < 2 || busy}
              onClick={handleMerge}
            >
              <Download size={16} />
              {busy ? "Menggabungkan..." : "Gabung & Unduh PDF"}
            </button>
            {mergeFiles.length > 0 && (
              <button type="button" className="btnGhost" onClick={() => setMergeFiles([])}>
                Bersihkan Daftar
              </button>
            )}
          </aside>
        </div>
      )}

      {/* 5. Pisah / Ekstrak PDF */}
      {tab === "split" && (
        <div className={styles.panel}>
          <div
            className={styles.dropZone}
            onClick={() => splitInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") splitInputRef.current?.click();
            }}
          >
            <div className={styles.dropIcon}>
              <FileText size={26} />
            </div>
            <div className={styles.dropTitle}>
              {splitFile ? splitFile.name : "Pilih file PDF yang ingin dipisahkan"}
            </div>
            <div className={styles.dropSub}>
              {splitFile && splitCount !== null
                ? `${splitCount} halaman · ${formatBytes(splitFile.size)}`
                : "Ekstrak halaman tertentu menjadi PDF baru"}
            </div>
            <input
              ref={splitInputRef}
              type="file"
              accept="application/pdf,.pdf"
              hidden
              onChange={(e) => {
                selectSplitFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          <aside className={styles.settingsCard}>
            <h2 className={styles.settingsTitle}>Pilih Halaman</h2>
            <div>
              <label className="fieldLabel" htmlFor="pdf-split-range">
                Rentang Halaman
              </label>
              <input
                id="pdf-split-range"
                type="text"
                className="fieldInput"
                placeholder="Mis. 1-3, 5"
                value={splitRange}
                onChange={(e) => setSplitRange(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btnPrimary"
              disabled={!splitFile || busy}
              onClick={handleSplit}
            >
              <Download size={16} />
              {busy ? "Mengekstrak..." : "Ekstrak & Unduh PDF"}
            </button>
          </aside>
        </div>
      )}

      {/* 6. Putar Halaman PDF */}
      {tab === "rotate" && (
        <div className={styles.panel}>
          <div
            className={styles.dropZone}
            onClick={() => rotateInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") rotateInputRef.current?.click();
            }}
          >
            <div className={styles.dropIcon}>
              <RotateCw size={26} />
            </div>
            <div className={styles.dropTitle}>
              {rotateFile ? rotateFile.name : "Pilih file PDF untuk diputar"}
            </div>
            <div className={styles.dropSub}>
              {rotateFile && rotateCount !== null
                ? `${rotateCount} halaman · ${formatBytes(rotateFile.size)}`
                : "Putar semua halaman atau rentang halaman tertentu"}
            </div>
            <input
              ref={rotateInputRef}
              type="file"
              accept="application/pdf,.pdf"
              hidden
              onChange={(e) => {
                selectRotateFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          <aside className={styles.settingsCard}>
            <h2 className={styles.settingsTitle}>Sudut Putaran</h2>
            <div>
              <label className="fieldLabel" htmlFor="pdf-rotate-angle">Derajat</label>
              <select
                id="pdf-rotate-angle"
                className="fieldSelect"
                value={rotateAngle}
                onChange={(e) => setRotateAngle(Number(e.target.value) as 90 | 180 | 270)}
              >
                <option value={90}>90° searah jarum jam</option>
                <option value={180}>180° terbalik</option>
                <option value={270}>270° (90° berlawanan)</option>
              </select>
            </div>
            <div>
              <label className="fieldLabel" htmlFor="pdf-rotate-range">
                Halaman (kosongkan = semua)
              </label>
              <input
                id="pdf-rotate-range"
                type="text"
                className="fieldInput"
                placeholder="Mis. 1, 3-4"
                value={rotateRange}
                onChange={(e) => setRotateRange(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btnPrimary"
              disabled={!rotateFile || busy}
              onClick={handleRotate}
            >
              <Download size={16} />
              {busy ? "Memutar..." : "Putar & Unduh PDF"}
            </button>
          </aside>
        </div>
      )}
    </AppShell>
  );
}
