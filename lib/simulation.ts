export type CalcState = {
  v: 1;
  type: string;
  scheme: string;
  basis: string;
  currency: string;
  graceType: string;
  values: Record<string, number>;
};
export type Summary = { type: string; text: string };
export type Simulation = { id: string; name: string; state: CalcState; summary: Summary; updatedAt: string };

export const MAX_NAME = 80;
export const MAX_PER_USER = 200;
export const MAX_BODY = 8000;

const FIELDS = [
  'principal', 'collateral', 'extra', 'admin', 'income', 'tenor',
  'fixMonths', 'grace', 'fixRate', 'floatRate', 'provisi', 'ratio'
];
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : null);

export const parseName = (v: unknown) => text(v, MAX_NAME);

export function parseState(v: unknown): CalcState | null {
  if (!isObj(v) || v.v !== 1 || !isObj(v.values)) return null;
  const type = text(v.type, 20), scheme = text(v.scheme, 20), basis = text(v.basis, 20);
  const currency = text(v.currency, 3), graceType = text(v.graceType, 20);
  if (!type || !scheme || !basis || !currency || !graceType) return null;
  const values: Record<string, number> = {};
  for (const k of FIELDS) {
    const n = v.values[k];
    if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return null;
    values[k] = n;
  }
  return { v: 1, type, scheme, basis, currency, graceType, values };
}

export function parseSummary(v: unknown): Summary | null {
  if (!isObj(v)) return null;
  const type = text(v.type, 60), t = text(v.text, 300);
  return type && t ? { type, text: t } : null;
}

// Vercel menolak body di atas 4,5 MB.
export const MAX_ATTACHMENTS = 4_000_000;
export const parseEmail = (v: unknown) => {
  const s = text(v, 254);
  return s && /^[^\s@,;<>()"\\]+@[^\s@,;<>()"\\]+\.[^\s@,;<>()"\\.]{2,}$/.test(s) ? s : null;
};
export const MAX_QUESTION = 1000;
