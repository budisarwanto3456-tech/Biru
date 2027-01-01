# Biru Notes — PWA akun pribadi

Aplikasi Notes berbasis PWA menggunakan Next.js 15, TypeScript, Tailwind, Tiptap, Cloudflare Worker dan Neon PostgreSQL.

## Jalankan

Node.js 22.18+:
```bash
npm ci
node --test tests/*.test.mjs
npm run build
```
Deploy Cloudflare menggunakan static assets di `out/` dan Worker `worker/cloudflare.mjs`. Build juga menghasilkan bundle Sites lama; keduanya kini menggunakan autentikasi Biru.

## Migrasi dan deploy aman

1. Backup database Neon / buat branch staging. Jalankan `migrations/0001_workspace.sql` jika tabel workspace belum ada, lalu `migrations/0002_biru_auth.sql` (pgcrypto diperlukan).
2. Atur secret runtime `DATABASE_URL` pada Worker `biru-notes`, dengan koneksi TLS Neon serta role runtime non-admin yang hanya diberi akses SELECT/INSERT/UPDATE/DELETE pada tabel Biru yang diperlukan; jangan memasukkan URL ke Git atau frontend.
3. Build command Cloudflare: `npm ci && npm run build`. Deploy command: `npx wrangler deploy`. Atau jalankan kedua command secara lokal dengan akun Cloudflare yang benar. Cek preview/staging dulu.
4. Setelah login, registrasi, logout, akses API tanpa cookie, dan isolasi dua akun dummy berhasil, nonaktifkan **hanya** policy Cloudflare Access untuk hostname aplikasi Biru. Jangan menonaktifkan Access untuk layanan lainnya. Worker harus tersedia publik untuk shell PWA, tetapi semua API catatan tetap memerlukan sesi sah. Atur WAF/rate limiting untuk /api/auth/* jika tersedia.
5. Tes instal PWA, login ulang, tutup/buka kembali, catatan tetap sinkron, dan pergantian akun. Jangan melakukan write pada catatan produksi untuk pengujian.

## Keamanan & batasan

- Email digunakan sebagai ID login dengan password minimal 12 karakter. Hash bcrypt cost 12 di Neon (pgcrypto, input SHA-256 ber-domain untuk menghindari batas 72 byte bcrypt). Tidak ada password asli di database. Email belum diverifikasi; reset password/OTP belum tersedia.
- Token sesi acak 256-bit; hanya hash SHA-256 token disimpan di DB. Cookie Secure + HttpOnly + SameSite=Strict; durasi tetap 30 hari; logout mencabut sesi. API menolak header identitas palsu, mutasi lintas origin, akun stale, dan percobaan login berlebihan.
- Catatan server terikat ID UUID akun (`biru:UUID`), tidak berdasarkan email yang dikirim klien. Neon menjadi satu-satunya penyimpanan permanen untuk catatan, folder, nama, foto profil, tema dan preferensi akun. Saat login pertama setelah pembaruan, data lama dari IndexedDB/localStorage digabung dengan data Neon; cache lama akun dihapus hanya setelah server mengonfirmasi hasil migrasi. Tidak ada penyimpanan catatan baru di browser. Internet diperlukan; perubahan yang belum dikonfirmasi hanya ada di memori halaman, dengan status dan peringatan sebelum keluar. Cache service worker hanya menyimpan shell/aset, tidak menyimpan API. Sesi tetap menggunakan cookie HttpOnly. Foto profil dikompres menjadi JPEG 256×256 dengan batas 96.000 karakter data URI. Tidak diperlukan tabel atau database baru; data preferensi berada di JSON workspace yang sudah terisolasi per akun.
- Workspace lama dengan owner_id Cloudflare/Sites dan data browser lama **tidak** dipindahkan/ditimpa otomatis. Jangan mengaitkan email yang belum diverifikasi ke data lama. Jika diperlukan, migrasikan via prosedur admin setelah pemilik akun diverifikasi dan backup dibuat.
- Jadwalkan pemeliharaan database oleh admin: hapus sesi kedaluwarsa dan baris biru_auth_limits yang lebih lama dari satu hari. Jangan hapus catatan lama.
- OCR membutuhkan unduhan model awal, dikte bergantung browser. Kata sandi catatan terkunci tidak dapat dipulihkan. Lampiran maksimal 1 MB per file dan 2 MB per catatan; workspace cloud maksimal 12 MB. PDF melalui dialog cetak.

## Verifikasi dan pemulihan email
- Terapkan `migrations/0003_email_verification.sql` pada database Biru sebelum deploy.
- Atur runtime Worker `RESEND_API_KEY` (secret, sending-only, dibatasi domain) dan `RESEND_FROM` (alamat pengirim terverifikasi). Jangan menyimpan key di git atau frontend.
- Pendaftaran dan login pertama akun lama memerlukan OTP email; sesi yang telah aktif tetap valid. Pemulihan password hanya untuk email yang telah diverifikasi, dan mencabut sesi lama. OTP berlaku 10 menit, maksimal lima percobaan, resend 60 detik dan batas permintaan server. Rotasi API key membatalkan challenge OTP yang sedang aktif.

Preview QA: verify migration, cross-device profile and note persistence on an isolated Neon branch before merge.

## Landing page Biru Notes

- `/landing/` adalah website pengenalan Biru Notes. Semua aset, CSS, dan demo interaktif terdapat di `public/landing/`, sehingga ikut diekspor ke `out/landing/` oleh build Next.js.
- `/` tetap membuka aplikasi PWA yang sudah terpasang; CTA landing page mengarah ke `/` pada domain yang sama. Manifest, autentikasi, dan database tidak berubah.
- Setelah Cloudflare membangun commit terbaru, buka `/landing/`. Landing page dapat diakses tanpa login aplikasi; bila Cloudflare Access masih aktif pada hostname, kebijakan tersebut tetap berlaku.
