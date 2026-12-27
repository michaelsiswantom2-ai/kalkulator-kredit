import { attachDatabasePool } from '@vercel/functions';
import { Pool } from 'pg';

let pool: Pool | undefined;

// pg sudah memperlakukan sslmode=prefer/require/verify-ca sebagai verify-full dan memberi peringatan.
// Tulis verify-full secara eksplisit: perilaku sama, peringatan hilang, tetap aman setelah pg diperbarui.
export function withVerifyFull(url?: string): string | undefined {
  return url?.replace(/([?&])sslmode=(?:prefer|require|verify-ca)(?=&|$)/, '$1sslmode=verify-full');
}

export function db(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: withVerifyFull(process.env.DATABASE_URL), max: 5 });
    attachDatabasePool(pool);
  }
  return pool;
}
