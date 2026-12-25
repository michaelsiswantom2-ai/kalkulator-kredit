import { expect, test } from 'vitest';
import { parseShared, toHash, toJson } from '@/lib/share';
import { parseEmail } from '@/lib/simulation';

const values = Object.fromEntries(
  ['principal', 'collateral', 'extra', 'admin', 'income', 'tenor', 'fixMonths', 'grace', 'fixRate', 'floatRate', 'provisi', 'ratio'].map((k, i) => [k, i + 0.25])
);
const state = { v: 1 as const, type: 'kpr', scheme: 'anuitas', basis: 'dsr', currency: 'IDR', graceType: 'io', values };
const shared = { name: 'Rumah “Ayah” 🏠', state };

test('tautan, kode, dan file kembali ke parameter yang sama', () => {
  const hash = toHash(shared);
  expect(hash).toMatch(/^#p=[\w-]+$/);
  for (const raw of [hash, 'https://contoh.id/' + hash, ` ${hash.slice(3)}\n`, toJson(shared)]) expect(parseShared(raw)).toEqual(shared);
});

test('masukan rusak ditolak', () => {
  for (const raw of ['', 'halo', '{}', '#p=', toHash(shared).slice(0, 80), '{"state":null}', 'x'.repeat(30_000),
    toJson({ name: '', state: { ...state, values: { ...values, tenor: -1 } } })]) expect(parseShared(raw)).toBeNull();
});

test('hanya satu alamat email biasa yang diterima', () => {
  expect(parseEmail(' a.b+c@contoh.co.id ')).toBe('a.b+c@contoh.co.id');
  for (const v of ['', 'a', 'a@b', 'a@b.id, c@d.id', 'a@b.id\nBcc: c@d.id', '"x" <a@b.id>', null, 5]) expect(parseEmail(v)).toBeNull();
});
