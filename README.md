# Kalkulator Kredit

Next.js + Clerk (login) + Neon Postgres (simulasi tersimpan), berjalan di Vercel.

- `public/calculator.js`: logika kalkulator; norma tiap jenis kredit ada di `TYPES`
- `lib/calculator-markup.ts`: markup kalkulator
- `components/SavedSimulations.tsx`: login dan daftar simulasi
- `app/api/simulations`: API; setiap query dibatasi `user_id`

Lokal: `vercel link`, `vercel env pull`, `npm install`, `npm run migrate`, `npm run dev`.
Tes API: `DATABASE_URL=postgres://…@localhost/… npm test` (hanya Postgres lokal).
Deploy: otomatis oleh Vercel setiap push ke `main` (tabel dibuat otomatis saat build).
