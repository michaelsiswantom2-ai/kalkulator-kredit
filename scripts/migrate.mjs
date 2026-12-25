// Membuat tabel bila belum ada. Aman dijalankan berulang (dipanggil di setiap build Vercel).
import pg from 'pg';

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL belum diatur');

const client = new pg.Client({ connectionString });
await client.connect();
try {
  await client.query(`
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
  `);
  console.log('Migrasi selesai');
} finally {
  await client.end();
}
