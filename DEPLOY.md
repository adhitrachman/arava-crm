# Panduan Deploy Online ke `arava.adhitdev.com` (Vercel + Turso + Zone Editor cPanel)

## Langkah 1: Buat Database Gratis di Turso (2 menit)
1. Buka **https://turso.tech** → daftar gratis (bisa login pakai GitHub).
2. Buat 1 database baru (misal nama: `arava-crm`, pilih region terdekat seperti **Singapore / Tokyo**).
3. Ambil **Database URL** (`libsql://...`) dan **Auth Token** dari dashboard Turso.

## Langkah 2: Deploy ke Vercel (2 menit)
1. Upload / push folder `arava-crm` ke **GitHub** (atau jalankan `npx vercel` dari terminal).
2. Di **Vercel** → **Settings → Environment Variables**, masukkan 5 variabel ini:
   - `TURSO_DATABASE_URL` = *(URL dari Turso)*
   - `TURSO_AUTH_TOKEN` = *(Token dari Turso)*
   - `ARAVA_USER` = `arava` *(atau sesuai keinginan)*
   - `ARAVA_PASS` = *(ganti dengan password yang kuat)*
   - `ARAVA_AUTH_SECRET` = *(teks acak panjang)*
3. Klik **Deploy** (data awal PT. ARAVA, APL NCC 2027, 53 Katalog, dan 95 Talent otomatis terisi saat pertama kali dibuka!).

## Langkah 3: Hubungkan Domain `arava.adhitdev.com` di cPanel
1. Di **Vercel** → **Settings → Domains** → masukkan `arava.adhitdev.com`.
2. Vercel akan menampilkan record DNS (`CNAME` `arava` → `cname.vercel-dns.com`).
3. Buka **cPanel `adhitdev.com` → Zone Editor → Manage** → klik **Add Record**:
   - **Type:** `CNAME`
   - **Name:** `arava.adhitdev.com.` *(atau ketik `arava`)*
   - **Record:** `cname.vercel-dns.com`
4. Tunggu beberapa menit sampai status di Vercel menjadi **Valid Configuration** (HTTPS otomatis aktif!).
