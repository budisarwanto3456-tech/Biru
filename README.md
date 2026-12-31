# Biru Notes — P7

Aplikasi Notes berbasis PWA menggunakan Next.js 15, TypeScript, Tailwind CSS, Tiptap, IndexedDB, serta backend Cloudflare Worker dan Neon PostgreSQL.

## Fitur P1–P7

- Catatan rich text, folder, tag, pinned, favorit, arsip, sampah, checklist, pencarian, dan autosave.
- Sinkronisasi workspace dengan Neon, kalender, agenda, pengingat, prioritas tugas, dan template.
- Smart Notes: dikte browser, OCR Tesseract, ringkasan lokal, perapian teks, AI perangkat jika tersedia.
- Kanvas tulisan tangan, lampiran, versi catatan, enkripsi AES-GCM, ekspor Markdown/TXT/PDF melalui cetak, dan personalisasi editor.

## Pengembangan lokal

Gunakan Node.js 22 atau lebih baru (Node.js 22.18+ untuk menjalankan tes TypeScript langsung).

```bash
npm ci
npm run dev
```

Buka http://localhost:3000. Mode lokal menyimpan catatan di browser. API sinkronisasi tidak otomatis tersedia pada Next.js dev server.

```bash
node --test tests/*.test.mjs
npm run build
```

Build menghasilkan static export di `out/` dan Worker terbundel di `dist/server/index.js`.

## Backend dan deployment

- Buat database Neon yang sesuai, lalu jalankan `migrations/0001_workspace.sql`.
- Set `DATABASE_URL` sebagai secret runtime Worker; jangan memasukkan koneksi asli ke Git.
- Backend saat ini menggunakan identitas yang diverifikasi oleh platform ChatGPT Sites. Untuk hosting mandiri, integrasikan autentikasi server-side yang tepercaya sebelum mengaktifkan API; jangan mempercayai header identitas dari klien publik.
- `.openai/hosting.json` merupakan template kosong. Isi ID project milik deployment yang sah bila menggunakan Sites.
- Repository ini berisi source code, bukan data catatan, penyimpanan browser, secret, atau konfigurasi produksi.

## Catatan penggunaan

OCR memerlukan unduhan model awal, dikte bergantung pada browser, dan AI perangkat bersifat opsional. Kata sandi catatan terkunci tidak dapat dipulihkan. Lampiran maksimal 1 MB per file dan 2 MB per catatan; workspace cloud maksimal 12 MB. PDF dihasilkan melalui dialog cetak browser.
