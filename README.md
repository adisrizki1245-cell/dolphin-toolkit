# Dolphin Toolkit

Website toolkit utilitas harian serbaguna yang **langsung bisa dipakai tanpa wajib login** (*guest-first*), dengan opsi **akun & sinkronisasi cloud** melalui database.

## Fitur Utama

1. **Notes** — catatan cepat dengan *auto-save*, *pin* ke sidebar beranda, filter tag, pencarian instan, ekspor/impor JSON, dan **ekspor langsung ke PDF**.
2. **Calculator** — mode standar, ilmiah (`sin`, `cos`, `tan`, `sqrt`, `log`, `ln`, faktorial, `DEG`/`RAD`), serta diskon & persentase lengkap dengan riwayat.
3. **Converter** — satuan (panjang, berat, suhu, volume, data, kecepatan), mata uang (cache kurs server 6 jam + fallback offline), zona waktu & selisih tanggal, serta teks/JSON/Base64/URL helper.
4. **QR Code Generator** — teks/URL, Wi-Fi, Email, WhatsApp; kustom warna dengan pengecekan kontras; unduh **PNG** & **SVG** (100% di browser).
5. **Password Generator** — CSPRNG (`crypto.getRandomValues`), mode random string & passphrase, serta pengukur entropi/kekuatan (100% lokal di browser).
6. **PDF Converter** — Gambar → PDF, PDF → Gambar (PNG/JPG + unduh ZIP), Teks/Markdown → PDF, Gabung (*Merge*), Pisah (*Split*), dan Putar Halaman (*Rotate*) — **100% lokal tanpa upload file ke server**.

## Cara Menjalankan di Lokal

Pastikan **Node.js 20 atau 22+** sudah terpasang:

```bash
git clone https://github.com/adisrizki1245-cell/dolphin-toolkit.git
cd dolphin-toolkit
cp .env.example .env
npm install
npx prisma db push
npm run dev
```

*(Di Windows PowerShell / CMD, gunakan `copy .env.example .env`.)*

Buka **`http://localhost:3000`** di browsermu.

## Menjalankan Unit Test

```bash
npx tsx --test tests/core.test.ts
```

## Deploy ke Produksi (Vercel + PostgreSQL)

1. Ubah `provider = "sqlite"` menjadi `"postgresql"` di `prisma/schema.prisma`.
2. Push ke GitHub dan import ke Vercel.
3. Buat database PostgreSQL (mis. Neon / Supabase) dan isi environment variable `DATABASE_URL` di Vercel.
4. Jalankan sekali untuk membuat tabel:
   ```bash
   DATABASE_URL="postgresql://..." npx prisma db push
   ```
5. Deploy — selesai!
