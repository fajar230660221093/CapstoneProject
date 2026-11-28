# Dokumen Teknologi dan Arsitektur Web

## SIM Karang Taruna Dusun Tagog

| Informasi | Keterangan |
| --- | --- |
| Nama sistem | SIM Karang Taruna Dusun Tagog (`sim-tagog`) |
| Jenis aplikasi | Sistem informasi organisasi + situs publik |
| Versi dokumen | 1.0 |
| Tanggal penyusunan | 23 November 2026 |
| Sumber acuan | `package.json`, `README.md`, `next.config.ts`, `components.json`, `netlify.toml`, kode di `src/`, migrasi di `supabase/migrations/`, dan panduan di `docs/` |
| Fungsi dokumen | Menjelaskan teknologi, arsitektur, fitur, keamanan, pengujian, dan deployment aplikasi secara rinci |

---

## Daftar Isi

1. [Ringkasan Sistem](#1-ringkasan-sistem)
2. [Tumpukan Teknologi](#2-tumpukan-teknologi)
3. [Arsitektur dan Struktur Proyek](#3-arsitektur-dan-struktur-proyek)
4. [Fitur dan Hak Akses](#4-fitur-dan-hak-akses)
5. [Data, Migrasi, dan Keamanan](#5-data-migrasi-dan-keamanan)
6. [Konfigurasi Lingkungan](#6-konfigurasi-lingkungan)
7. [Alur Pengembangan](#7-alur-pengembangan)
8. [Pengujian](#8-pengujian)
9. [Deployment](#9-deployment)
10. [Referensi](#10-referensi)

---

## 1. Ringkasan Sistem

SIM Karang Taruna Dusun Tagog adalah website untuk mengelola kegiatan, arsip dokumen, dan kas organisasi. Situs publiknya menampilkan agenda serta laporan kas yang dapat dibaca warga tanpa login, sementara data pribadi, nota, dan dokumen internal tetap tertutup.

Dua kawasan utama aplikasi:

- **Situs publik** — information untuk warga, selalu terang, tidak memakai sidebar admin, dan tidak menampilkan nama anggota, pencatat, lampiran nota, maupun audit log.
- **Aplikasi pengurus** — area login dengan menu yang menyesuaikan peran (Ketua, Bendahara, Pengurus).

> **Catatan:** tidak ada peran `admin` di dalam aplikasi. Fungsi administratif dipegang **Ketua**, sedangkan pembuatan akun awal dilakukan admin teknis melalui Supabase Dashboard. Lihat `docs/DOKUMEN-ALUR-SISTEM-DAN-ERD.md` untuk detail aktor dan alur sistem.

---

## 2. Tumpukan Teknologi

### 2.1 Frontend

| Teknologi | Versi | Fungsi |
| --- | --- | --- |
| Next.js | 16.4.2 | Framework App Router, Server Components, Server Actions, Turbopack |
| React | 19.3.0 | Library antarmuka |
| TypeScript | ^5 | Pengetikan statis (mode `strict`) |
| Tailwind CSS | ^4 | Utility-first CSS, terintegrasi via `@tailwindcss/turbopack` |
| tw-animate-css | ^1.4.0 | Utilitas animasi untuk Tailwind |
| shadcn/ui | ^4.22.1 (CLI) | Generator komponen UI (style `radix-nova`) |
| Radix UI | ^1.8.1 | Primitif komponen accessibility-ready |
| lucide-react | ^1.61.0 | Pustaka ikon |
| class-variance-authority | ^0.7.1 | Varian kelas komponen |
| sonner | ^2.0.8 | Notifikasi/toast |

### 2.2 Backend dan Data

| Teknologi | Versi | Fungsi |
| --- | --- | --- |
| Supabase | — | Backend-as-a-Service: Postgres, Auth, Storage |
| `@supabase/supabase-js` | ^2.118.0 | Klien database dan Storage |
| `@supabase/ssr` | ^0.12.7 | Integrasi sesi Auth dengan Next.js (cookie SSR) |
| Postgres RLS | — | Hak akses ditegakkan di database |
| Migrasi SQL | `0001`–`0007` | Skema inti, transaksi & audit, RLS, RPC, view publik, aktivitas, konten situs |

### 2.3 Form, Laporan, dan Utilitas

| Pustaka | Versi | Fungsi |
| --- | --- | --- |
| react-hook-form | ^7.90.0 | Pengelolaan form |
| `@hookform/resolvers` | ^5.9.2 | Integrasi resolver validasi |
| zod | ^4.6.7 | Skema validasi data |
| ExcelJS | ^4.4.0 | Ekspor laporan Excel (hanya sisi server) |
| `@react-pdf/renderer` | ^4.9.0 | Pembuatan laporan PDF |
| papaparse | ^5.7.0 | Parsing file impor CSV |
| date-fns | ^4.4.0 | Format dan perhitungan tanggal |
| browser-image-compression | ^2.0.2 | Kompresi gambar sebelum diunggah |

### 2.4 Pengujian dan Tooling

| Teknologi | Versi | Fungsi |
| --- | --- | --- |
| Vitest | ^5.0.5 | Unit test (lingkungan `node`, globals aktif) |
| `@testing-library/react` | ^16.3.3 | Helper pengujian komponen |
| jsdom | ^30.1.3 | DOM simulasi untuk pengujian |
| Playwright | ^1.64.1 | E2E test (ponsel 360px dan laptop 1280px) |
| ESLint | ^9 | Static analysis (`core-web-vitals` + TypeScript) |
| Vite | ^8.3.5 | Runner untuk Vitest |
| `vite-tsconfig-paths` | ^6.1.1 | Resolusi alias `@/*` saat test |

---

## 3. Arsitektur dan Struktur Proyek

### 3.1 Pola Arsitektur

- **App Router** dengan route group untuk memisahkan kawasan publik dan aplikasi: `(public)` dan `(app)`.
- **Server Components** untuk pengambilan data awal; interaksi memakai Server Actions/route handler.
- **Fitur per domain** (`src/features/*`) agar logika bisnis tidak menumpuk di halaman.
- **Supabase SSR** untuk sesi login berbasis cookie, sehingga peran bisa diperiksa di server.
- **Keamanan berlapis**: UI → Server Action/route handler → RLS Postgres.

### 3.2 Peta Folder

```text
src/
├── app/
│   ├── (app)/                 # Area pengurus (butuh login)
│   │   ├── aktivitas/         # Log aktivitas
│   │   ├── arsip/             # Arsip dokumen
│   │   ├── dasbor/            # Ringkasan untuk pengurus
│   │   ├── kas/               # Transaksi kas
│   │   ├── kelola/            # Kelola agenda, kategori, impor, dll.
│   │   ├── pengaturan/        # Pengaturan konten publik
│   │   ├── profil/            # Profil pengguna
│   │   └── layout.tsx         # Sidebar + shell aplikasi
│   ├── (public)/
│   │   ├── (situs)/           # /, /tentang, /agenda, /transparansi, /kontak
│   │   ├── masuk/             # Halaman login
│   │   └── layout.tsx
│   ├── api/
│   │   ├── health/            # Health check
│   │   └── laporan/           # import-preview, import-template, rekap
│   ├── globals.css            # Tailwind + token tema
│   ├── layout.tsx             # Root layout
│   ├── robots.ts              # robots.txt
│   └── sitemap.ts             # sitemap.xml
├── components/                # Komponen bersama + komponen UI shadcn
├── features/
│   ├── activities/            # Agenda kegiatan
│   ├── audit/                 # Jejak aktivitas
│   ├── auth/                  # Login & peran
│   ├── documents/             # Arsip dokumen
│   ├── imports/               # Impor transaksi
│   ├── periods/               # Periode aktif
│   ├── profiles/              # Profil/keanggotaan
│   ├── public/                # Query view publik
│   ├── reports/               # Rekap, Excel, PDF (LPJ)
│   └── transactions/          # Kas, saldo, kategori
├── lib/
│   ├── supabase/              # Klien server/browser/middleware
│   ├── dates.ts, money.ts, storage.ts, ...  # Utilitas
├── types/                     # Definisi tipe TypeScript
└── proxy.ts                   # Middleware/proxy Next.js

supabase/
├── migrations/                # 0001_init_core.sql s/d 0007_public_site_content.sql
├── seeds/                     # Data awal
└── setup_public_pages.sql     # Gabungan migrasi 0005–0007

tests/unit/                    # Unit test Vitest
tests/e2e/                     # E2E Playwright (dikonfigurasi di playwright.config.ts)
docs/                          # Dokumentasi sistem dan panduan
scripts/backup-db.sh           # Skrip backup database
.github/workflows/             # Otomasi (antara lain backup)
```

### 3.3 Konfigurasi Penting

- `next.config.ts` — header keamanan (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), aturan Turbopack untuk CSS, dan `serverExternalPackages: ["exceljs"]` agar pustaka ~21 MB tidak ikut ter-bundle.
- `components.json` — konfigurasi shadcn/ui: style `radix-nova`, RSC + TSX, CSS `src/app/globals.css`, base color `neutral`, ikon `lucide`, alias `@/components`, `@/lib`, `@/hooks`.
- `tsconfig.json` — `strict: true`, `moduleResolution: bundler`, alias `@/* → ./src/*`.
- `netlify.toml` — build `npm run build`, publish `.next`, Node 22.
- `vitest.config.ts` / `playwright.config.ts` — konfigurasi pengujian.

---

## 4. Fitur dan Hak Akses

### 4.1 Halaman Publik (tanpa login)

| Rute | Isi |
| --- | --- |
| `/` | Beranda: profil singkat, agenda terdekat, ringkasan kas |
| `/tentang` | Cerita, nilai, visi, dan misi organisasi |
| `/agenda` | Agenda mendatang dan kegiatan yang sudah berlangsung |
| `/transparansi` | Total kas, grafik bulanan, rekap kategori, rincian transaksi |
| `/kontak` | Alamat, telepon/WhatsApp, email, dan media sosial |

Konten Beranda, Tentang, dan Kontak diatur di `/pengaturan/publik` oleh Ketua. Agenda yang ditandai publik muncul di `/agenda`; agenda batal tidak ditampilkan. Transaksi bisa disembunyikan dari publik lewat tombol **Tampil di publik** di halaman detail transaksi.

### 4.2 Menu Pengurus (login di `/masuk`)

| Peran | Menu yang tersedia |
| --- | --- |
| **Ketua** (`chairman`) | Dasbor, arsip, kas, rekap, agenda, pengaturan publik, log aktivitas |
| **Bendahara** (`treasurer`) | Dasbor, arsip, kas, rekap, agenda, kategori, impor, log aktivitas |
| **Pengurus** (`manager`) | Dasbor, arsip, agenda |

### 4.3 Ringkasan Kemampuan

- Arsip dokumen dengan riwayat versi dan penyimpanan privat di Supabase Storage.
- Pencatatan pemasukan/pengeluaran kas beserta bukti/nota.
- Perhitungan saldo, rekap kategori, dan rekap bulanan otomatis.
- Ekspor laporan PDF dan Excel, serta template/import pratinjau CSV.
- Pengelolaan agenda kegiatan yang dapat dipublikasikan.
- Jejak aktivitas (audit log) atas perubahan data penting.
- Hak akses berlapis: UI, Server Action, dan RLS database.

---

## 5. Data, Migrasi, dan Keamanan

### 5.1 Migrasi Database

| File | Isi |
| --- | --- |
| `0001_init_core.sql` | Tabel inti organisasi/keanggotaan |
| `0002_transactions_audit.sql` | Transaksi dan audit log |
| `0003_rls_policies.sql` | Kebijakan Row Level Security |
| `0004_rpc_functions.sql` | Fungsi/RPC database |
| `0005_public_transparency.sql` | View `public_*` untuk transparansi |
| `0006_activities.sql` | Tabel aktivitas/agenda |
| `0007_public_site_content.sql` | Kolom konten situs publik |

Halaman publik membutuhkan migrasi `0005`–`0007`. Sebagai alternatif tanpa CLI, salin isi `supabase/setup_public_pages.sql` ke SQL Editor Supabase. Setelah migrasi: transaksi lama otomatis `is_public = true`, bendahara bisa menyembunyikan transaksi, agenda publik tampil di `/agenda`, dan view publik hanya membuka kolom aman.

### 5.2 Prinsip Keamanan

- **RLS** adalah pembatas akses utama, bukan sekadar menyembunyikan tombol di UI.
- **View `public_*`** hanya membuka kolom aman untuk pengguna anonim; tabel asli tetap tertutup.
- **Storage privat**: nota dan dokumen diakses lewat *signed URL* berumur pendek.
- **Soft delete** pada data operasional penting (transaksi dan dokumen dapat dipulihkan).
- **Satu periode aktif** saja; periode lama harus diarsipkan sebelum yang baru dibuat.
- **Pengeluaran manual wajib memiliki minimal satu bukti/nota** (kecuali hasil impor).
- **Header keamanan HTTP** ditambahkan untuk seluruh rute lewat `next.config.ts`.
- Tidak ada registrasi mandiri; akun dibuat oleh admin teknis, peran diatur Ketua.

---

## 6. Konfigurasi Lingkungan

Salin `.env.example` menjadi `.env.local`, lalu isi nilai dari Supabase Dashboard → Project Settings → API.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

| Variabel | Fungsi | Catatan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase | Dipakai klien browser/server |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Kunci publishable (anon baru) | Aman di browser |
| `NEXT_PUBLIC_APP_URL` | URL aplikasi | Metadata, sitemap, robots, tautan bagikan, health check; ganti dengan URL produksi saat deploy |
| `SUPABASE_SERVICE_ROLE_KEY` | Hanya skrip backup GitHub Actions | **Jangan** di-commit atau dipakai di kode aplikasi |
| `SUPABASE_DB_PASSWORD`, `SUPABASE_DB_HOST`, `SUPABASE_DB_PORT`, `SUPABASE_DB_NAME` | `pg_dump` untuk backup | Disimpan di GitHub Secrets |
| `BACKUP_SUPABASE_*`, `BACKUP_BUCKET_NAME` | Project Supabase cadangan | "Lemari cadangan" hasil backup |

---

## 7. Alur Pengembangan

```bash
npm install                 # Instal dependensi
cp .env.example .env.local  # Salin konfigurasi lingkungan
npm run dev                 # Jalankan server pengembangan (http://localhost:3000)
```

Perintah yang tersedia (`package.json`):

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan Next.js |
| `npm run build` | Build produksi |
| `npm run start` | Jalankan hasil build produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | Pemeriksaan TypeScript (`tsc --noEmit`) |
| `npm test` | Seluruh unit test |
| `npm run test:unit` | Unit test saja |
| `npm run test:integration` | Integration test |
| `npm run test:e2e` | Playwright E2E |
| `npm run test:watch` | Vitest mode watch |
| `npm run db:push` | Terapkan migrasi via Supabase CLI |
| `npm run db:seed` | Reset + push + seed database |

Migrasi dengan CLI:

```bash
npx supabase link --project-ref <project-ref>
npx supabase db push
```

> Next.js 16 membawa perubahan yang tidak kompatibel dengan versi lama. Sebelum menulis kode, baca panduan terkait di `node_modules/next/dist/docs/` sesuai instruksi `AGENTS.md`.

---

## 8. Pengujian

- **Unit dan integrasi (Vitest)** — lingkungan `node`, pola `tests/**/*.test.ts(x)`, pengecualian `tests/e2e/**`. Fokus pada logika murni: saldo, tanggal, parsing impor, rekap, dan rekap publik.
- **E2E (Playwright)** — dua proyek: `ponsel` (Pixel 7, viewport 360×740, sesuai NFR-02) dan `laptop` (Desktop Chrome, 1280×800). `baseURL` default `http://localhost:3000`, bisa ditimpa `E2E_BASE_URL`. Trace aktif saat retry pertama; screenshot saat gagal.
- Komponen antarmuka lebih banyak diuji lewat Playwright daripada jsdom.

---

## 9. Deployment

- Platform: **Netlify** (`netlify.toml`).
- Build command: `npm run build`; direktori publish: `.next`; versi Node: 22.
- Variabel lingkungan (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL`) diisi melalui dashboard Netlify, bukan disimpan di file konfigurasi.
- Kredensial sensitif untuk backup disimpan sebagai GitHub Secrets dan dipakai workflow di `.github/workflows/` bersama `scripts/backup-db.sh`.
- `NEXT_PUBLIC_APP_URL` harus diganti dengan URL produksi agar metadata, sitemap, robots, tautan bagikan, dan health check menunjuk ke domain yang benar.

---

## 10. Referensi

| Dokumen | Isi |
| --- | --- |
| `README.md` | Ringkasan proyek, rute, peran, perintah, dan tumpukan teknologi |
| `AGENTS.md` | Aturan pengembangan (khususnya Next.js 16) |
| `docs/DOKUMEN-ALUR-SISTEM-DAN-ERD.md` | Use case, flowchart, activity, sequence diagram, dan ERD |
| `docs/PANDUAN-PENGGUNA.md` | Panduan pemakaian aplikasi |
| `docs/PANDUAN-BACKUP-DAN-PEMULIHAN.md` | Prosedur backup dan pemulihan data |
| `docs/PANDUAN-SERAH-TERIMA-ADMIN.md` | Panduan serah terima admin |

---

> Dokumen ini merangkum kondisi kode pada versi 1.0. Jika dependensi atau arsitektur berubah, perbarui tabel versi di `package.json` dan bagian yang terkait.
