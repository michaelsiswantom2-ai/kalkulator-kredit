// Format berbagi parameter: tautan "#p=<base64url JSON>" dan file .json dengan isi yang sama.
import { parseName, parseState, type CalcState } from './simulation';

export type Shared = { name: string; state: CalcState };

const APP = 'kalkulator-kredit';
export const MAX_IMPORT = 20_000;

export const toJson = ({ name, state }: Shared) => JSON.stringify({ app: APP, name, state }, null, 2);

export function toHash({ name, state }: Shared): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ name, state }));
  return '#p=' + btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Menerima tautan, kode di belakang "#p=", atau isi file .json.
export function parseShared(input: string): Shared | null {
  let text = input.trim();
  if (!text || text.length > MAX_IMPORT) return null;
  try {
    if (!text.startsWith('{')) {
      const code = text.slice(text.indexOf('#p=') + 1).replace(/^p=/, '').replace(/-/g, '+').replace(/_/g, '/');
      text = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(code), (c) => c.charCodeAt(0)));
    }
    const data = JSON.parse(text);
    const state = parseState(data?.state);
    return state && { name: parseName(data.name) ?? '', state };
  } catch {
    return null;
  }
}
