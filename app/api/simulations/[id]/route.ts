import { db } from '@/lib/db';
import { fail, readBody, requireUser } from '@/lib/http';
import { parseName, parseState, parseSummary } from '@/lib/simulation';

type Ctx = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Body berisi `name` (ganti nama), atau `state` + `summary` (timpa isi), atau semuanya.
export async function PATCH(req: Request, { params }: Ctx) {
  const userId = await requireUser();
  if (!userId) return fail(401, 'Silakan masuk terlebih dahulu.');
  const { id } = await params;
  if (!UUID.test(id)) return fail(404, 'Simulasi tidak ditemukan.');
  const body = await readBody(req);
  if (!body) return fail(400, 'Data simulasi tidak valid.');

  const hasName = 'name' in body, hasState = 'state' in body;
  const name = hasName ? parseName(body.name) : null;
  const state = hasState ? parseState(body.state) : null;
  const summary = hasState ? parseSummary(body.summary) : null;
  if ((!hasName && !hasState) || (hasName && !name) || (hasState && (!state || !summary))) {
    return fail(400, 'Data simulasi tidak valid.');
  }
  const { rows } = await db().query(
    `UPDATE simulations
        SET name = COALESCE($3, name), state = COALESCE($4::jsonb, state),
            summary = COALESCE($5::jsonb, summary), updated_at = now()
      WHERE id = $1 AND user_id = $2
      RETURNING id, name, state, summary, updated_at AS "updatedAt"`,
    [id, userId, name, state && JSON.stringify(state), summary && JSON.stringify(summary)]
  );
  return rows.length ? Response.json({ simulation: rows[0] }) : fail(404, 'Simulasi tidak ditemukan.');
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const userId = await requireUser();
  if (!userId) return fail(401, 'Silakan masuk terlebih dahulu.');
  const { id } = await params;
  if (!UUID.test(id)) return fail(404, 'Simulasi tidak ditemukan.');
  const { rowCount } = await db().query('DELETE FROM simulations WHERE id = $1 AND user_id = $2', [id, userId]);
  return rowCount ? new Response(null, { status: 204 }) : fail(404, 'Simulasi tidak ditemukan.');
}
