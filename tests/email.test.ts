import { execFileSync } from 'node:child_process';
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';

const m = vi.hoisted(() => ({ userId: null as string | null, status: 'verified', send: vi.fn() }));
vi.mock('@clerk/nextjs/server', () => ({
  auth: async () => ({ userId: m.userId }),
  currentUser: async () => ({ primaryEmailAddress: { emailAddress: 'saya@contoh.id', verification: { status: m.status } } })
}));
vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail: m.send }) } }));

import { POST } from '@/app/api/email/route';
import { db } from '@/lib/db';

if (!/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? '')) throw new Error('Tes hanya boleh memakai Postgres lokal');

const req = (to: string, files: Record<string, string>) => {
  const f = new FormData();
  f.set('to', to);
  for (const [k, v] of Object.entries(files)) f.set(k, new Blob([v]), 'x');
  return new Request('http://x', { method: 'POST', body: f });
};
const ok = () => req('teman@contoh.id', { pdf: '%PDF-1.4', xlsx: 'PK\x03\x04' });

beforeAll(() => { execFileSync('node', ['scripts/migrate.mjs'], { env: { ...process.env, DATABASE_URL_UNPOOLED: '' } }); });
beforeEach(async () => {
  await db().query('TRUNCATE usage_log');
  Object.assign(m, { userId: 'a', status: 'verified' });
  m.send.mockReset();
  Object.assign(process.env, { GMAIL_USER: 'situs@gmail.com', GMAIL_APP_PASSWORD: 'abcd efgh' });
});
afterAll(() => db().end());

test('mengirim lampiran dan mencantumkan pengirim', async () => {
  expect((await POST(ok())).status).toBe(200);
  const mail = m.send.mock.calls[0][0];
  expect(mail).toMatchObject({ to: { address: 'teman@contoh.id' }, replyTo: { address: 'saya@contoh.id' } });
  expect(mail.text).toContain('saya@contoh.id');
  expect(mail.attachments.map((a: { filename: string }) => a.filename)).toEqual(['simulasi-kredit.pdf', 'simulasi-kredit.xlsx']);
});

test('menolak permintaan yang tidak sah tanpa mengirim', async () => {
  expect((await POST(req('bukan-email', { pdf: '%PDF-' }))).status).toBe(400);
  expect((await POST(req('a@b.id', {}))).status).toBe(400);
  expect((await POST(req('a@b.id', { pdf: '<html>' }))).status).toBe(400);
  expect((await POST(req('a@b.id', { pdf: '%PDF-' + 'x'.repeat(4_000_000) }))).status).toBe(413);
  m.status = 'unverified';
  expect((await POST(ok())).status).toBe(403);
  m.userId = null;
  expect((await POST(ok())).status).toBe(401);
  m.userId = 'a';
  delete process.env.GMAIL_USER;
  expect((await POST(ok())).status).toBe(503);
  expect(m.send).not.toHaveBeenCalled();
});

test('maksimal 10 per akun walau bersamaan; kiriman gagal tidak memakan jatah', async () => {
  m.send.mockRejectedValueOnce(new Error('smtp'));
  vi.spyOn(console, 'error').mockImplementationOnce(() => {});
  expect((await POST(ok())).status).toBe(502);
  const codes = (await Promise.all(Array.from({ length: 13 }, () => POST(ok())))).map((r) => r.status);
  expect(codes.filter((c) => c === 200)).toHaveLength(10);
  expect(codes.filter((c) => c === 429)).toHaveLength(3);
  m.userId = 'b';
  expect((await POST(ok())).status).toBe(200);
});
