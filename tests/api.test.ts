// Perlu Postgres lokal: DATABASE_URL=postgres://... npm test
import { execFileSync } from 'node:child_process';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';

const who = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock('@clerk/nextjs/server', () => ({ auth: async () => who }));

import { DELETE, PATCH } from '@/app/api/simulations/[id]/route';
import { GET, POST } from '@/app/api/simulations/route';
import { db } from '@/lib/db';

if (!/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? '')) throw new Error('Tes hanya boleh memakai Postgres lokal');

const values = Object.fromEntries(
  ['principal', 'collateral', 'extra', 'admin', 'income', 'tenor', 'fixMonths', 'grace', 'fixRate', 'floatRate', 'provisi', 'ratio'].map((k) => [k, 1])
);
const state = { v: 1, type: 'kpr', scheme: 'anuitas', basis: 'dsr', currency: 'IDR', graceType: 'io', values };
const summary = { type: 'KPR', text: 'Plafon Rp 1' };
const req = (body: unknown) => new Request('http://x', { method: 'POST', body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

beforeAll(async () => {
  execFileSync('node', ['scripts/migrate.mjs'], { env: { ...process.env, DATABASE_URL_UNPOOLED: '' } });
  execFileSync('node', ['scripts/migrate.mjs'], { env: { ...process.env, DATABASE_URL_UNPOOLED: '' } });
  await db().query('TRUNCATE simulations');
});
afterAll(() => db().end());

test('menolak pengguna yang belum masuk', async () => {
  who.userId = null;
  const id = crypto.randomUUID();
  expect((await GET()).status).toBe(401);
  expect((await POST(req({}))).status).toBe(401);
  expect((await PATCH(req({}), ctx(id))).status).toBe(401);
  expect((await DELETE(req({}), ctx(id))).status).toBe(401);
});

test('simpan, ganti nama, timpa, hapus; terpisah antar pengguna', async () => {
  who.userId = 'a';
  const made = await POST(req({ name: ' Rumah ', state, summary }));
  expect(made.status).toBe(201);
  const { simulation } = await made.json();
  expect(simulation).toMatchObject({ name: 'Rumah', state, summary });

  who.userId = 'b';
  expect((await (await GET()).json()).simulations).toEqual([]);
  expect((await PATCH(req({ name: 'x' }), ctx(simulation.id))).status).toBe(404);
  expect((await DELETE(req({}), ctx(simulation.id))).status).toBe(404);

  who.userId = 'a';
  const renamed = await (await PATCH(req({ name: 'Ruko' }), ctx(simulation.id))).json();
  expect(renamed.simulation).toMatchObject({ name: 'Ruko', state });
  const next = { ...state, values: { ...values, principal: 5e12 } };
  const over = await (await PATCH(req({ state: next, summary }), ctx(simulation.id))).json();
  expect(over.simulation).toMatchObject({ name: 'Ruko', state: next });
  expect((await DELETE(req({}), ctx(simulation.id))).status).toBe(204);
  expect((await (await GET()).json()).simulations).toEqual([]);
});

test('menolak data tidak valid', async () => {
  who.userId = 'a';
  for (const b of [null, [], {}, { name: '', state, summary }, { name: 'x'.repeat(81), state, summary },
    { name: 'x', state: { ...state, values: { ...values, tenor: '12' } }, summary }, { name: 'x', state, summary, pad: 'x'.repeat(9000) }]) {
    expect((await POST(req(b))).status).toBe(400);
  }
  expect((await PATCH(req({}), ctx(crypto.randomUUID()))).status).toBe(400);
  expect((await PATCH(req({ name: 'x' }), ctx('bukan-uuid'))).status).toBe(404);
});

test('membatasi 200 simulasi per pengguna', async () => {
  who.userId = 'c';
  await db().query(`INSERT INTO simulations (user_id, name, state, summary) SELECT 'c', 'n', '{}', '{}' FROM generate_series(1, 200)`);
  expect((await POST(req({ name: 'x', state, summary }))).status).toBe(409);
});
