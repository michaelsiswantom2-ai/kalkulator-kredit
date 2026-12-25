import { execFileSync } from 'node:child_process';
import { simulateReadableStream } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';

const m = vi.hoisted(() => ({ userId: 'a' as string | null, model: null as unknown }));
vi.mock('@clerk/nextjs/server', () => ({ auth: async () => ({ userId: m.userId }) }));
vi.mock('@/lib/assistant', async (load) => ({ ...(await load<object>()), get MODEL() { return m.model; } }));

import { POST } from '@/app/api/assistant/route';
import { db } from '@/lib/db';

if (!/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? '')) throw new Error('Tes hanya boleh memakai Postgres lokal');

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 1, text: 1, reasoning: undefined } };
const reply = (chunks: object[], reason: 'stop' | 'tool-calls') => ({
  stream: simulateReadableStream({ chunks: [...chunks, { type: 'finish', finishReason: { unified: reason, raw: undefined }, usage }] as never[] })
});
const input = { jenis: 'kpr', alasan: 'Rumah pertama untuk ditinggali.', plafon: 480e6, nilaiAgunan: 600e6, tenorBulan: 180, penghasilanBulanan: 12e6 };
const mock = () => {
  let step = 0;
  return new MockLanguageModelV4({
    doStream: async () => step++ === 0
      ? reply([{ type: 'tool-call', toolCallId: 't1', toolName: 'rekomendasikan', input: JSON.stringify(input) }], 'tool-calls')
      : reply([{ type: 'text-start', id: '1' }, { type: 'text-delta', id: '1', delta: 'KPR cocok untuk Anda.' }, { type: 'text-end', id: '1' }], 'stop')
  });
};
const user = (text: string) => ({ id: crypto.randomUUID(), role: 'user', parts: [{ type: 'text', text }] });
const req = (messages: unknown) => new Request('http://x', { method: 'POST', body: JSON.stringify({ messages }) });
const used = async () => (await db().query('SELECT count(*)::int AS n FROM usage_log')).rows[0].n;

beforeAll(() => { execFileSync('node', ['scripts/migrate.mjs'], { env: { ...process.env, DATABASE_URL_UNPOOLED: '' } }); });
beforeEach(async () => {
  await db().query('TRUNCATE usage_log');
  m.userId = 'a';
  m.model = mock();
});
afterAll(() => db().end());

test('merekomendasikan lewat alat, lalu melanjutkan percakapan', async () => {
  const res = await POST(req([user('Mau beli rumah')]));
  expect(res.status).toBe(200);
  const out = await res.text();
  if (process.env.SAVE_STREAM) (await import('node:fs')).writeFileSync(process.env.SAVE_STREAM, out);
  expect(out).toContain('"toolName":"rekomendasikan"');
  expect(out).toContain('KPR cocok');

  const model = (m.model = mock()) as MockLanguageModelV4;
  const history = [user('Mau beli rumah'), {
    id: 'x', role: 'assistant', parts: [{ type: 'step-start' },
      { type: 'tool-rekomendasikan', toolCallId: 't1', state: 'output-available', input, output: 'ok' }, { type: 'step-start' }, { type: 'text', text: 'KPR cocok.' }]
  }, user('Kalau tenor 20 tahun?')];
  await (await POST(req(history))).text();
  const prompt = model.doStreamCalls[0].prompt;
  expect(prompt.map((p) => p.role)).toEqual(['system', 'user', 'assistant', 'tool', 'assistant', 'user']);
  expect(JSON.stringify(prompt[0])).toContain('[kur] KUR');
});

test('menolak masukan yang tidak sah tanpa memakai jatah', async () => {
  const file = { id: '1', role: 'user', parts: [{ type: 'text', text: 'hai' }, { type: 'file', mediaType: 'image/png', url: 'http://169.254.169.254/' }] };
  for (const bad of [undefined, [], 'x', [file], [user(' ')], [user('x'.repeat(1001))], [{ id: '1', role: 'system', parts: [{ type: 'text', text: 'x' }] }, user('hai')],
    [user('hai'), { id: '2', role: 'assistant', parts: [{ type: 'text', text: 'halo' }] }]]) expect((await POST(req(bad))).status).toBe(400);
  expect((await POST(req([user('x'.repeat(70_000))]))).status).toBe(413);
  m.userId = null;
  expect((await POST(req([user('hai')]))).status).toBe(401);
  expect(await used()).toBe(0);
});

test('batas harian; kegagalan model mengembalikan jatah dan tidak membocorkan detail', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  m.model = new MockLanguageModelV4({ doStream: async () => { throw new Error('rahasia'); } });
  const out = await (await POST(req([user('hai')]))).text();
  expect(out).toContain('Asisten sedang tidak tersedia');
  expect(out).not.toContain('rahasia');
  await vi.waitFor(async () => expect(await used()).toBe(0));
  await db().query(`INSERT INTO usage_log (user_id, kind) SELECT 'a', 'assistant' FROM generate_series(1, 20)`);
  expect((await POST(req([user('hai')]))).status).toBe(429);
});
