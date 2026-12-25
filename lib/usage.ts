import { db } from './db';

// Batas pemakaian per 24 jam: per akun dan seluruh situs (kuota Gmail dan biaya AI ditanggung pemilik situs).
export const LIMITS = {
  email: { user: 10, site: 300 },
  assistant: { user: 10, site: 90 } // paket gratis Groq: 100 per hari
};

// Memesan satu jatah. Dikunci supaya permintaan bersamaan tidak melewati batas.
export async function reserve(kind: keyof typeof LIMITS, userId: string): Promise<{ id: string } | 'user' | 'site'> {
  const limit = LIMITS[kind];
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['usage_log:' + kind]);
    await client.query(`DELETE FROM usage_log WHERE kind = $1 AND created_at < now() - interval '24 hours'`, [kind]);
    const { rows: [n] } = await client.query(
      `SELECT count(*)::int AS site, (count(*) FILTER (WHERE user_id = $2))::int AS mine FROM usage_log WHERE kind = $1`,
      [kind, userId]);
    const full = n.mine >= limit.user ? 'user' : n.site >= limit.site ? 'site' : null;
    const id = full ? null : (await client.query(
      'INSERT INTO usage_log (user_id, kind) VALUES ($1, $2) RETURNING id', [userId, kind])).rows[0].id;
    await client.query('COMMIT');
    return full ?? { id };
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export const release = (id: string) => db().query('DELETE FROM usage_log WHERE id = $1', [id]);
