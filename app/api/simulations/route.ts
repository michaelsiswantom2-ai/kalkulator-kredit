import { db } from '@/lib/db';
import { fail, readBody, requireUser } from '@/lib/http';
import { MAX_PER_USER, parseName, parseState, parseSummary } from '@/lib/simulation';

export async function GET() {
  const userId = await requireUser();
  if (!userId) return fail(401, 'Silakan masuk terlebih dahulu.');
  const { rows } = await db().query(
    `SELECT id, name, state, summary, updated_at AS "updatedAt"
       FROM simulations WHERE user_id = $1 ORDER BY updated_at DESC LIMIT ${MAX_PER_USER}`,
    [userId]
  );
  return Response.json({ simulations: rows });
}

export async function POST(req: Request) {
  const userId = await requireUser();
  if (!userId) return fail(401, 'Silakan masuk terlebih dahulu.');
  const body = await readBody(req);
  const name = parseName(body?.name), state = parseState(body?.state), summary = parseSummary(body?.summary);
  if (!name || !state || !summary) return fail(400, 'Data simulasi tidak valid.');
  const { rows } = await db().query(
    `INSERT INTO simulations (user_id, name, state, summary)
     SELECT $1::text, $2::text, $3::jsonb, $4::jsonb
      WHERE (SELECT count(*) FROM simulations WHERE user_id = $1::text) < ${MAX_PER_USER}
     RETURNING id, name, state, summary, updated_at AS "updatedAt"`,
    [userId, name, JSON.stringify(state), JSON.stringify(summary)]
  );
  if (!rows.length) return fail(409, `Batas ${MAX_PER_USER} simulasi tercapai. Hapus yang tidak dipakai.`);
  return Response.json({ simulation: rows[0] }, { status: 201 });
}
