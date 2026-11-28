# Dokumen Migrasi Basis Data

## SIM Karang Taruna Dusun Tagog

| Informasi | Keterangan |
| --- | --- |
| Nama sistem | SIM Karang Taruna Dusun Tagog (`sim-tagog`) |
| Versi dokumen | 1.0 |
| Tanggal penyusunan | 28 November 2026 |
| Sumber acuan | `supabase/migrations/0001_init_core.sql` sampai `0007_public_site_content.sql`, `README.md`, dan kode aplikasi terkait |
| Fungsi dokumen | Menjelaskan jumlah migrasi, perubahan skema penting, alasan perubahan, dan catatan pengelolaan migrasi |

---

## 1. Ringkasan

Selama pengembangan, skema basis data dikelola melalui **7 berkas migrasi SQL** yang diberi nomor urut dan diterapkan secara berurutan (`0001` sampai `0007`). Pendekatan ini dipakai agar setiap perubahan struktur, aturan integritas, dan kebijakan keamanan tercatat, dapat ditinjau ulang, dan dapat diterapkan ulang di lingkungan lain melalui Supabase CLI (`supabase db push`) atau SQL Editor.

Catatan ini penting karena tim mengakui belum terbiasa mengelola migrasi SQL secara terstruktur (Tabel 2.4). Perubahan skema adalah area yang paling mahal ketika salah: kesalahan pada tabel, constraint, trigger, RPC, atau RLS dapat berdampak langsung pada integritas data, keamanan akses, dan perilaku aplikasi.

## 2. Daftar Migrasi

| No | Berkas | Fokus utama | Dampak utama |
| --- | --- | --- | --- |
| 1 | `0001_init_core.sql` | Fondasi skema inti | Enum, profil/peran, periode, organisasi, kategori, dokumen, versi dokumen |
| 2 | `0002_transactions_audit.sql` | Transaksi kas dan audit | Transaksi kas, lampiran, audit log, aturan bukti pengeluaran |
| 3 | `0003_rls_policies.sql` | Keamanan database | RLS, guard trigger, bucket Storage privat, policy akses |
| 4 | `0004_rpc_functions.sql` | Operasi atomik lewat RPC | Fungsi create/update/import transaksi dan create dokumen+versi |
| 5 | `0005_public_transparency.sql` | Transparansi publik | Kolom `is_public`, view publik, grant SELECT aman untuk anon |
| 6 | `0006_activities.sql` | Agenda kegiatan | Tabel agenda, RLS agenda, view agenda publik |
| 7 | `0007_public_site_content.sql` | Konten situs publik | Kolom konten organisasi untuk Beranda/Tentang/Kontak |

## 3. Perubahan Penting dan Alasannya

### 3.1 `0001_init_core.sql` — Fondasi skema inti

**Perubahan penting:**
- Menambahkan ekstensi `pgcrypto` dan `pg_trgm`.
- Mendefinisikan enum domain: `app_role`, `period_status`, `document_status`, `transaction_kind`, `transaction_source`, `category_kind`.
- Membuat tabel inti: `profiles`, `periods`, `organization_profiles`, `document_categories`, `transaction_categories`, `documents`, `document_versions`.
- Menambahkan trigger `updated_at`, trigger pembuatan profil otomatis saat user Auth dibuat, dan fungsi helper peran (`current_role`, `is_chairman`, `is_treasurer`, `is_board`).
- Menambahkan constraint/index penting, termasuk unique index satu periode aktif (`periods_single_active`).

**Alasan:**
- Menetapkan model data dan peran sejak awal agar fitur aplikasi memiliki fondasi yang konsisten.
- Memastikan aturan dasar seperti satu periode aktif dan relasi dokumen-periode-kategori ditegakkan di database.
- Menyediakan helper peran yang stabil untuk dipakai policy RLS dan guard trigger pada migrasi berikutnya.

### 3.2 `0002_transactions_audit.sql` — Transaksi kas, lampiran, dan audit

**Perubahan penting:**
- Membuat tabel `cash_transactions`, `transaction_attachments`, dan `audit_logs`.
- Menambahkan index pencarian/pelaporan, termasuk indeks tanggal, kategori, dan trigram deskripsi.
- Menambahkan trigger audit `log_cash_transaction_changes()` untuk mencatat insert/update/delete/restore transaksi kas.
- Menambahkan constraint trigger deferred `assert_expense_has_receipt()` yang mewajibkan pengeluaran manual memiliki minimal satu bukti/nota.
- Memberi pengecualian untuk transaksi `source = 'import'` karena nota fisik data lama mungkin berada di arsip lama.
- Membuat view `period_balances` untuk ringkasan saldo per periode.

**Alasan:**
- Menjaga integritas data keuangan: nominal harus valid, transaksi terikat periode, dan pengeluaran manual tidak boleh tanpa bukti.
- Menyediakan jejak aktivitas (audit trail) yang ditulis oleh trigger, bukan oleh klien, sehingga lebih dapat dipercaya.
- Mendukung kebutuhan pelaporan saldo per periode tanpa menghitung ulang logika dasar di banyak tempat.

### 3.3 `0003_rls_policies.sql` — RLS, guard trigger, dan Storage privat

**Perubahan penting:**
- Menambahkan guard trigger:
  - `guard_profile_role_changes`: hanya Ketua boleh mengubah peran/status aktif akun.
  - `guard_document_archive`: hanya Ketua boleh mengarsipkan/memulihkan dokumen.
  - `guard_attachment_removal`: mencegah pengeluaran aktif kehilangan semua bukti nota.
- Mengaktifkan Row Level Security pada tabel operasional.
- Membuat policy SELECT/INSERT/UPDATE/DELETE sesuai peran; tabel operasional tidak diberi policy DELETE hard delete.
- Membuat bucket Storage privat `documents` dan `receipts` beserta policy akses Storage.
- Menetapkan `organization_profiles` dapat dibaca publik untuk kebutuhan kop/halaman publik.

**Alasan:**
- Hak akses harus ditegakkan di database, bukan hanya disembunyikan di UI.
- Mencegah aksi berisiko seperti hard delete data operasional, perubahan peran oleh non-Ketua, atau akses bukti nota oleh peran yang tidak berhak.
- Menjaga berkas arsip dan nota tetap privat, dengan akses melalui aturan Storage dan signed URL.

### 3.4 `0004_rpc_functions.sql` — Fungsi RPC untuk operasi atomik

**Perubahan penting:**
- Menambah fungsi RPC:
  - `create_cash_transaction(...)`
  - `update_cash_transaction(...)`
  - `import_cash_transactions(...)`
  - `create_document_with_version(...)`
- Semua fungsi memakai `SECURITY INVOKER` dan `search_path = public`.
- Memberi `GRANT EXECUTE` ke role `authenticated`.

**Alasan:**
- Aturan "pengeluaran wajib ada nota" di `0002` menggunakan constraint trigger deferred saat COMMIT. PostgREST menjalankan request terpisah sebagai transaksi terpisah, sehingga insert transaksi dan insert lampiran lewat dua request bisa gagal.
- RPC memastikan transaksi kas + lampiran, atau dokumen + versi awal, dibuat dalam satu transaksi database.
- `SECURITY INVOKER` dipakai agar RLS tetap berlaku untuk pengguna yang memanggil fungsi.

### 3.5 `0005_public_transparency.sql` — Transparansi publik yang aman

**Perubahan penting:**
- Menambah kolom `is_public boolean not null default true` pada `cash_transactions`.
- Menambah index parsial untuk query transaksi publik.
- Membuat view publik dengan `security_barrier = true`:
  - `public_periods`
  - `public_period_balances`
  - `public_transactions`
  - `public_transaction_categories`
- Memberi grant `SELECT` pada view tersebut ke `anon` dan `authenticated`.

**Alasan:**
- Warga perlu melihat informasi kas secara transparan tanpa login.
- Data sensitif tidak boleh ikut terbuka. View publik hanya mengekspos kolom aman dan tidak memuat identitas pencatat, anggota, lampiran, atau audit log.
- Kolom `is_public` memberi kontrol operasional: Bendahara dapat menyembunyikan transaksi tertentu dari publik tanpa mengarsipkan data asli.

### 3.6 `0006_activities.sql` — Agenda kegiatan

**Perubahan penting:**
- Menambah enum `activity_status` (`planned`, `ongoing`, `done`, `cancelled`).
- Membuat tabel `activities` dengan validasi rentang waktu (`ends_at >= starts_at`).
- Menambahkan index agenda dan index parsial agenda publik.
- Mengaktifkan RLS: pengurus dapat membaca/membuat/mengubah; tidak ada policy DELETE.
- Membuat view `public_activities` untuk agenda publik yang tidak dibatalkan.

**Alasan:**
- Agenda perlu dikelola pengurus tetapi juga bisa ditampilkan ke publik.
- Status `cancelled` lebih aman daripada hard delete karena riwayat kegiatan tetap terjaga.
- View publik membatasi data yang tampil dan menyembunyikan identitas pembuat agenda.

### 3.7 `0007_public_site_content.sql` — Konten situs publik

**Perubahan penting:**
- Menambah kolom pada `organization_profiles`: `tagline`, `about_text`, `vision`, `mission`, `contact_phone`, `contact_email`, `instagram_url`, `facebook_url`, `maps_url`.
- Mengisi nilai awal dengan `coalesce(...)` agar data yang sudah ada tidak ditimpa.
- Menambahkan komentar kolom untuk dokumentasi skema.

**Alasan:**
- Halaman publik (Beranda, Tentang, Kontak) perlu dapat diperbarui oleh Ketua tanpa mengubah kode.
- `coalesce` mencegah migrasi menimpa konten yang mungkin sudah disesuaikan pengurus.
- Perubahan ini melengkapi kebutuhan CMS sederhana yang tetap berada dalam kontrol RLS tabel `organization_profiles`.

## 4. Catatan Pengelolaan Migrasi

1. **Urutan wajib**: migrasi harus dijalankan berurutan dari `0001` sampai `0007` karena migrasi berikutnya bergantung pada tabel, enum, fungsi, atau policy dari migrasi sebelumnya.
2. **Jangan ubah migrasi lama secara sembarangan**: jika sistem sudah dipakai, perubahan skema sebaiknya dibuat lewat migrasi baru agar riwayat perubahan tetap jelas.
3. **Uji sebelum diterapkan**: validasi SQL, RLS, RPC, dan dampak ke aplikasi sebelum `supabase db push` atau eksekusi di SQL Editor produksi.
4. **Periksa dampak keamanan**: setiap perubahan skema harus dievaluasi terhadap RLS, Storage policy, view publik, dan fungsi SECURITY DEFINER/INVOKER.
5. **Dokumentasikan alasan**: setiap migrasi bukan hanya "apa yang berubah", tetapi "mengapa berubah", karena skema adalah kontrak data jangka panjang.

## 5. Kesimpulan

Perubahan skema pada proyek ini tidak hanya menambah tabel, tetapi juga membentuk aturan bisnis dan keamanan di level database: integritas transaksi kas, pembatasan peran, privasi data, transparansi publik, dan keterlacakan audit. Oleh karena itu, pengelolaan migrasi SQL secara terstruktur menjadi praktik penting untuk mengurangi risiko kesalahan yang mahal selama pengembangan dan pemeliharaan.