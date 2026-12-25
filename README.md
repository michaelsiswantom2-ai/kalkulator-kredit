# Kalkulator Kredit

Next.js + Clerk (login) + Neon Postgres (simulasi tersimpan), berjalan di Vercel.

- `lib/loan-types.ts`: nilai tipikal dan norma tiap jenis kredit (dipakai kalkulator dan asisten AI)
- `public/calculator.js`: logika kalkulator
- `lib/calculator-markup.ts`: markup kalkulator
- `components/SavedSimulations.tsx`: login dan daftar simulasi
- `app/api/simulations`: API; setiap query dibatasi `user_id`
- `lib/share.ts`, `components/ShareDialogs.tsx`: bagikan dan impor parameter (tautan `#p=…` atau file .json)
- `app/api/email`, `lib/email.ts`: kirim PDF/spreadsheet lewat Gmail
- `components/Assistant.tsx`, `app/api/assistant`, `lib/assistant.ts`: asisten AI (model dan instruksi) lewat Vercel AI Gateway
- `lib/usage.ts`: batas harian email dan asisten, per akun dan seluruh situs

Lokal: `vercel link`, `vercel env pull`, `npm install`, `npm run migrate`, `npm run dev`.
Tes API: `DATABASE_URL=postgres://…@localhost/… npm test` (hanya Postgres lokal).
Deploy: otomatis oleh Vercel setiap push ke `main` (tabel dibuat otomatis saat build).

Variabel yang diisi manual di Vercel: `GMAIL_USER` (alamat Gmail pengirim) dan `GMAIL_APP_PASSWORD` (App Password Google). Tanpa keduanya, fitur kirim email menampilkan pesan belum aktif. Asisten AI tidak butuh kunci di Vercel, tetapi akun Vercel harus punya kredit AI Gateway.
