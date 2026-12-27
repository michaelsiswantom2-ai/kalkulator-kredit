// Membuat tabel bila belum ada. Aman dijalankan berulang (dipanggil di setiap build Vercel).
import pg from 'pg';

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL belum diatur');

// Sama seperti lib/db.ts: sslmode=verify-full eksplisit agar pg tidak memberi peringatan SSL.
const client = new pg.Client({
  connectionString: connectionString.replace(/([?&])sslmode=(?:prefer|require|verify-ca)(?=&|$)/, '$1sslmode=verify-full'),
});
await client.connect();
try {
  await client.query(`
    -- Satu transaksi; dikunci karena dua build Vercel bisa berjalan bersamaan.
    SELECT pg_advisory_xact_lock(hashtext('migrate'));
    CREATE TABLE IF NOT EXISTS simulations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id text NOT NULL,
      name text NOT NULL,
      state jsonb NOT NULL,
      summary jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS simulations_user_updated ON simulations (user_id, updated_at DESC);
    CREATE TABLE IF NOT EXISTS usage_log (
      id bigserial PRIMARY KEY,
      user_id text NOT NULL,
      kind text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS usage_log_kind_created ON usage_log (kind, created_at);
  `);
  console.log('Migrasi selesai');
} finally {
  await client.end();
}
