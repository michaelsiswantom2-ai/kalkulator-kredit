import { auth } from '@clerk/nextjs/server';
import { MAX_BODY } from './simulation';

export const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function requireUser(): Promise<string | null> {
  return (await auth()).userId;
}

export async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  const raw = await req.text();
  if (raw.length > MAX_BODY) return null;
  try {
    const v = JSON.parse(raw);
    return typeof v === 'object' && v !== null && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}
