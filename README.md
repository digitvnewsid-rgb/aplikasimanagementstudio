# DIGI Studio — Sistem Manajemen Operasional

Sistem manajemen operasional lengkap untuk PT. Digi Kreasi Nusantara (DIGI Studio).

## 🚀 Deployment ke cPanel (Paling Mudah & Direkomendasikan)

Aplikasi ini adalah **Static Website** murni. Tidak perlu Node.js server.

### Cara Deploy ke cPanel:

1. **Build Aplikasi**
   ```bash
   npm install
   npm run build
   ```
   Hasilnya ada di folder `dist/`

2. **Upload ke cPanel**
   - Buka **File Manager** di cPanel
   - Masuk ke folder `public_html`
   - Upload **semua file** dari folder `dist/` ke dalam `public_html`

3. **Buat File .htaccess**
   Buat file baru di `public_html` dengan nama `.htaccess` dan isi berikut:

   ```apache
   <IfModule mod_rewrite.c>
     RewriteEngine On
     RewriteBase /
     RewriteRule ^index\.html$ - [L]
     RewriteCond %{REQUEST_FILENAME} !-f
     RewriteCond %{REQUEST_FILENAME} !-d
     RewriteRule . /index.html [L]
   </IfModule>
   ```

4. **Selesai**
   Buka domain Anda. Aplikasi sudah jalan.

---

## Node.js Version

Gunakan **Node.js v22** di cPanel jika Anda menggunakan terminal.

---

## Generate Database PostgreSQL

1. Login sebagai Super Admin
2. Buka menu **Pengaturan**
3. Scroll ke bawah
4. Klik **Download schema.sql**
5. Jalankan file tersebut di PostgreSQL / Supabase / Neon

---

Dibuat khusus untuk hosting cPanel NVMe.

---

## Node.js Version

Disarankan menggunakan **Node.js v22** di cPanel (jika menggunakan terminal/SSH).

```bash
node -v   # pastikan versi 22.x
```

---

## Fitur Utama

- Login dengan Role-based Access (Super Admin, Admin, Project Manager, Finance, Inventory Staff)
- Manajemen Proyek + Biaya Manual + Freelance
- Invoice dengan Line Items (Kwitansi)
- Payroll (Bulanan & Freelance)
- Inventaris + Checkout Alat
- Laporan + Export PDF/Excel
- Pengaturan Perusahaan + Upload Logo

---

## Cara Generate Database PostgreSQL

1. Login sebagai **Super Admin**
2. Buka menu **Pengaturan**
3. Scroll ke bawah
4. Klik tombol **"Download schema.sql (PostgreSQL Ready)"**
5. File `digi_studio_schema.sql` akan otomatis ter-download
6. Jalankan file tersebut di PostgreSQL / Supabase / Neon

---

## Catatan Penting untuk cPanel

- Jangan upload folder `node_modules`
- Jangan upload folder `src`
- Hanya upload isi folder `dist` setelah di-build
- Pastikan `.htaccess` sudah dibuat

---

## Tech Stack

- React 19 + Vite
- Tailwind CSS
- jsPDF + SheetJS (untuk export)
- localStorage (untuk demo)

Untuk production full, ganti localStorage dengan PostgreSQL + API.

---

Dibuat untuk PT. Digi Kreasi Nusantara | DIGI Studio
