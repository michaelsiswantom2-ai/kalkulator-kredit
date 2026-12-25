# Kalkulator Kredit

Next.js + Clerk (login) + Neon Postgres (simulasi tersimpan), berjalan di Vercel.

- `public/calculator.js`: logika kalkulator; norma tiap jenis kredit ada di `TYPES`
- `lib/calculator-markup.ts`: markup kalkulator
- `components/SavedSimulations.tsx`: login dan daftar simulasi
- `app/api/simulations`: API; setiap query dibatasi `user_id`
- `lib/share.ts`, `components/ShareDialogs.tsx`: bagikan dan impor parameter (tautan `#p=…` atau file .json)
- `app/api/email`, `lib/email.ts`: kirim PDF/spreadsheet lewat Gmail; batas 10 email per akun dan 300 per situs tiap 24 jam

Lokal: `vercel link`, `vercel env pull`, `npm install`, `npm run migrate`, `npm run dev`.
Tes API: `DATABASE_URL=postgres://…@localhost/… npm test` (hanya Postgres lokal).
Deploy: otomatis oleh Vercel setiap push ke `main` (tabel dibuat otomatis saat build).

Variabel yang diisi manual di Vercel: `GMAIL_USER` (alamat Gmail pengirim) dan `GMAIL_APP_PASSWORD` (App Password Google). Tanpa keduanya, fitur kirim email menampilkan pesan belum aktif.
