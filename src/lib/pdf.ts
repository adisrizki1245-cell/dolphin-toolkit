import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";

export type PdfPageSizeKey = "a4" | "letter" | "fit";
export type PdfOrientation = "portrait" | "landscape";

export interface ImageToPdfOptions {
  pageSize: PdfPageSizeKey;
  orientation: PdfOrientation;
  marginPt: number;
}

export interface TextToPdfOptions {
  title?: string;
  pageSize: "a4" | "letter";
  marginPt: number;
  fontSize: number;
}

export interface ImageInputItem {
  name: string;
  type: string;
  bytes: Uint8Array;
}

const PAGE_DIMS: Record<"a4" | "letter", [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

/**
 * Parses human-friendly page ranges like "1-3, 5, 8-10" into unique 1-based page numbers
 * preserving the user's requested order.
 */
export function parsePageRanges(spec: string, totalPages: number): number[] {
  if (!Number.isInteger(totalPages) || totalPages <= 0) {
    throw new Error("Jumlah halaman PDF tidak valid");
  }
  const cleaned = spec.trim();
  if (!cleaned) {
    throw new Error("Masukkan rentang halaman, misalnya: 1-3, 5");
  }

  const result: number[] = [];
  const seen = new Set<number>();
  const parts = cleaned.split(",").map((p) => p.trim()).filter(Boolean);

  if (parts.length === 0) {
    throw new Error("Format rentang halaman tidak valid");
  }

  for (const part of parts) {
    const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) {
      throw new Error(`Format "${part}" tidak valid. Gunakan angka atau rentang seperti 1-3.`);
    }
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;

    if (start < 1 || end < 1) {
      throw new Error("Nomor halaman dimulai dari 1");
    }
    if (start > totalPages || end > totalPages) {
      throw new Error(`Halaman melebihi total dokumen (${totalPages} halaman)`);
    }

    const step = start <= end ? 1 : -1;
    for (let p = start; step > 0 ? p <= end : p >= end; p += step) {
      if (!seen.has(p)) {
        seen.add(p);
        result.push(p);
      }
    }
  }

  return result;
}

/**
 * Converts arbitrary images (PNG/JPG/WebP) to PNG bytes in the browser via canvas when needed.
 */
async function ensureEmbeddableImage(
  pdfDoc: PDFDocument,
  item: ImageInputItem
): Promise<{ width: number; height: number; embedded: Awaited<ReturnType<PDFDocument["embedPng"]>> }> {
  const mime = item.type.toLowerCase();
  if (mime === "image/png" || item.name.toLowerCase().endsWith(".png")) {
    const img = await pdfDoc.embedPng(item.bytes);
    return { width: img.width, height: img.height, embedded: img };
  }
  if (
    mime === "image/jpeg" ||
    mime === "image/jpg" ||
    item.name.toLowerCase().endsWith(".jpg") ||
    item.name.toLowerCase().endsWith(".jpeg")
  ) {
    const img = await pdfDoc.embedJpg(item.bytes);
    return { width: img.width, height: img.height, embedded: img };
  }

  // Fallback for WebP/BMP/GIF in browser via Canvas -> PNG
  if (typeof document === "undefined") {
    throw new Error(`Format gambar tidak didukung di lingkungan ini: ${item.type}`);
  }
  const ab = item.bytes.buffer.slice(
    item.bytes.byteOffset,
    item.bytes.byteOffset + item.bytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([ab], { type: item.type || "image/webp" });
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia di browser");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const pngBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Gagal mengonversi gambar"))), "image/png");
  });
  const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
  const img = await pdfDoc.embedPng(pngBytes);
  return { width: img.width, height: img.height, embedded: img };
}

export async function imagesToPdf(
  items: ImageInputItem[],
  options: ImageToPdfOptions
): Promise<Uint8Array> {
  if (items.length === 0) throw new Error("Tambahkan minimal satu gambar");

  const pdfDoc = await PDFDocument.create();
  const margin = Math.max(0, Math.min(72, options.marginPt));

  for (const item of items) {
    const { width: imgW, height: imgH, embedded } = await ensureEmbeddableImage(pdfDoc, item);

    let pageW: number;
    let pageH: number;
    if (options.pageSize === "fit") {
      pageW = imgW + margin * 2;
      pageH = imgH + margin * 2;
    } else {
      const [w, h] = PAGE_DIMS[options.pageSize];
      pageW = options.orientation === "landscape" ? h : w;
      pageH = options.orientation === "landscape" ? w : h;
    }

    const page = pdfDoc.addPage([pageW, pageH]);
    const availW = Math.max(10, pageW - margin * 2);
    const availH = Math.max(10, pageH - margin * 2);
    const scale = Math.min(availW / imgW, availH / imgH);
    const drawW = imgW * scale;
    const drawH = imgH * scale;
    const x = (pageW - drawW) / 2;
    const y = (pageH - drawH) / 2;

    page.drawImage(embedded, { x, y, width: drawW, height: drawH });
  }

  return pdfDoc.save();
}

/**
 * Replaces characters outside WinAnsi range so StandardFonts never throws encoding errors.
 */
function sanitizeWinAnsi(text: string): string {
  return text
    .replaceAll("\t", "  ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, "-")
    .replace(/…/g, "...")
    .replace(/•/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

function wrapText(
  text: string,
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  size: number,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Hard-break very long single words
      if (font.widthOfTextAtSize(word, size) > maxWidth) {
        let chunk = "";
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, size) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function textToPdf(
  rawText: string,
  options: TextToPdfOptions
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const [pageW, pageH] = PAGE_DIMS[options.pageSize];
  const margin = Math.max(24, Math.min(96, options.marginPt));
  const contentWidth = pageW - margin * 2;
  const baseSize = Math.max(9, Math.min(18, options.fontSize));

  let page = pdfDoc.addPage([pageW, pageH]);
  let cursorY = pageH - margin;

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < margin) {
      page = pdfDoc.addPage([pageW, pageH]);
      cursorY = pageH - margin;
    }
  };

  if (options.title?.trim()) {
    const titleText = sanitizeWinAnsi(options.title.trim());
    const titleSize = baseSize + 8;
    const titleLines = wrapText(titleText, bold, titleSize, contentWidth);
    for (const line of titleLines) {
      ensureSpace(titleSize * 1.35);
      page.drawText(line, {
        x: margin,
        y: cursorY - titleSize,
        size: titleSize,
        font: bold,
        color: rgb(0.28, 0.13, 0.42),
      });
      cursorY -= titleSize * 1.35;
    }
    cursorY -= 6;
    page.drawLine({
      start: { x: margin, y: cursorY },
      end: { x: pageW - margin, y: cursorY },
      thickness: 1,
      color: rgb(0.84, 0.78, 0.9),
    });
    cursorY -= 14;
  }

  const normalizedLines = rawText.replace(/\r\n/g, "\n").split("\n");
  for (const rawLine of normalizedLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      cursorY -= baseSize * 0.85;
      ensureSpace(baseSize);
      continue;
    }

    let size = baseSize;
    let font = regular;
    let text = sanitizeWinAnsi(rawLine);
    let indent = 0;

    if (trimmed.startsWith("### ")) {
      size = baseSize + 2;
      font = bold;
      text = sanitizeWinAnsi(trimmed.slice(4));
      cursorY -= 4;
    } else if (trimmed.startsWith("## ")) {
      size = baseSize + 4;
      font = bold;
      text = sanitizeWinAnsi(trimmed.slice(3));
      cursorY -= 6;
    } else if (trimmed.startsWith("# ")) {
      size = baseSize + 6;
      font = bold;
      text = sanitizeWinAnsi(trimmed.slice(2));
      cursorY -= 8;
    } else if (/^[-*]\s+/.test(trimmed)) {
      text = `- ${sanitizeWinAnsi(trimmed.replace(/^[-*]\s+/, ""))}`;
      indent = 12;
    }

    const wrapped = wrapText(text, font, size, contentWidth - indent);
    const lineHeight = size * 1.45;
    for (const line of wrapped) {
      ensureSpace(lineHeight);
      page.drawText(line, {
        x: margin + indent,
        y: cursorY - size,
        size,
        font,
        color: rgb(0.11, 0.08, 0.16),
      });
      cursorY -= lineHeight;
    }
  }

  return pdfDoc.save();
}

export async function mergePdfs(pdfBytesList: Uint8Array[]): Promise<Uint8Array> {
  if (pdfBytesList.length < 2) {
    throw new Error("Pilih minimal 2 file PDF untuk digabungkan");
  }
  const merged = await PDFDocument.create();
  for (const bytes of pdfBytesList) {
    const doc = await loadPdfSafe(bytes);
    const indices = doc.getPageIndices();
    const copied = await merged.copyPages(doc, indices);
    for (const p of copied) merged.addPage(p);
  }
  return merged.save();
}

export async function splitPdf(pdfBytes: Uint8Array, rangeSpec: string): Promise<Uint8Array> {
  const doc = await loadPdfSafe(pdfBytes);
  const pages1Based = parsePageRanges(rangeSpec, doc.getPageCount());
  const out = await PDFDocument.create();
  const copied = await out.copyPages(
    doc,
    pages1Based.map((p) => p - 1)
  );
  for (const p of copied) out.addPage(p);
  return out.save();
}

export async function rotatePdf(
  pdfBytes: Uint8Array,
  angle: 90 | 180 | 270,
  rangeSpec?: string
): Promise<Uint8Array> {
  const doc = await loadPdfSafe(pdfBytes);
  const total = doc.getPageCount();
  const targets =
    rangeSpec && rangeSpec.trim()
      ? new Set(parsePageRanges(rangeSpec, total))
      : new Set(Array.from({ length: total }, (_, i) => i + 1));

  for (const pageNum of targets) {
    const page = doc.getPage(pageNum - 1);
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + angle) % 360));
  }
  return doc.save();
}

export async function getPdfPageCount(pdfBytes: Uint8Array): Promise<number> {
  const doc = await loadPdfSafe(pdfBytes);
  return doc.getPageCount();
}

async function loadPdfSafe(bytes: Uint8Array): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(bytes);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (/encrypt|password/i.test(msg)) {
      throw new Error("File PDF terkunci password. Hapus proteksi password terlebih dahulu.");
    }
    throw new Error("File PDF tidak dapat dibaca atau rusak.");
  }
}

export interface RenderedPdfPage {
  pageNumber: number;
  dataUrl: string;
  blob: Blob;
  width: number;
  height: number;
}

/**
 * Dynamically imports pdfjs-dist only in the browser when user converts PDF -> Images.
 * Uses local /pdf.worker.min.mjs copied to /public.
 */
export async function renderPdfToImages(
  pdfBytes: Uint8Array,
  options: {
    format: "png" | "jpeg";
    scale: number;
    rangeSpec?: string;
    quality?: number;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<RenderedPdfPage[]> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const copy = new Uint8Array(pdfBytes);
  const loadingTask = pdfjsLib.getDocument({ data: copy });
  const pdf = await loadingTask.promise;

  const pageNumbers =
    options.rangeSpec && options.rangeSpec.trim()
      ? parsePageRanges(options.rangeSpec, pdf.numPages)
      : Array.from({ length: pdf.numPages }, (_, i) => i + 1);

  const results: RenderedPdfPage[] = [];
  const mime = options.format === "png" ? "image/png" : "image/jpeg";
  const quality = options.format === "jpeg" ? options.quality ?? 0.92 : undefined;

  for (let i = 0; i < pageNumbers.length; i++) {
    const pageNum = pageNumbers[i];
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: options.scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D tidak tersedia di browser");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport, canvas } as Parameters<
      typeof page.render
    >[0]).promise;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Gagal merender halaman ke gambar"))),
        mime,
        quality
      );
    });
    const dataUrl = canvas.toDataURL(mime, quality);
    results.push({
      pageNumber: pageNum,
      dataUrl,
      blob,
      width: canvas.width,
      height: canvas.height,
    });
    options.onProgress?.(i + 1, pageNumbers.length);
  }

  await loadingTask.destroy();
  return results;
}

export async function bundleImagesToZip(
  pages: RenderedPdfPage[],
  baseName: string,
  format: "png" | "jpeg"
): Promise<Blob> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();
  const ext = format === "png" ? "png" : "jpg";
  for (const p of pages) {
    const padded = String(p.pageNumber).padStart(3, "0");
    zip.file(`${baseName}-halaman-${padded}.${ext}`, p.blob);
  }
  return zip.generateAsync({ type: "blob" });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function triggerBytesDownload(
  bytes: Uint8Array,
  filename: string,
  mime = "application/pdf"
): void {
  const ab = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  triggerBlobDownload(new Blob([ab], { type: mime }), filename);
}
