import { currentUser } from '@clerk/nextjs/server';
import { type Attachment, emailConfigured, sendSimulation } from '@/lib/email';
import { fail, requireUser } from '@/lib/http';
import { MAX_ATTACHMENTS, parseEmail } from '@/lib/simulation';
import { LIMITS, release, reserve } from '@/lib/usage';

export const maxDuration = 45;

const KINDS = [
  { field: 'pdf', magic: '%PDF-', filename: 'simulasi-kredit.pdf' },
  { field: 'xlsx', magic: 'PK\x03\x04', filename: 'simulasi-kredit.xlsx' }
];

export async function POST(req: Request) {
  const userId = await requireUser();
  if (!userId) return fail(401, 'Silakan masuk terlebih dahulu.');
  if (!emailConfigured()) return fail(503, 'Pengiriman email belum diaktifkan di situs ini.');

  const form = await req.formData().catch(() => null);
  const to = parseEmail(form?.get('to'));
  if (!to) return fail(400, 'Alamat email tidak valid.');

  const attachments: Attachment[] = [];
  for (const { field, magic, filename } of KINDS) {
    const file = form!.get(field);
    if (file === null) continue;
    if (!(file instanceof Blob)) return fail(400, 'Lampiran tidak valid.');
    const content = Buffer.from(await file.arrayBuffer());
    if (content.subarray(0, magic.length).toString('latin1') !== magic) return fail(400, 'Lampiran tidak valid.');
    attachments.push({ filename, content });
  }
  if (!attachments.length) return fail(400, 'Pilih minimal satu format lampiran.');
  if (attachments.reduce((n, a) => n + a.content.length, 0) > MAX_ATTACHMENTS) return fail(413, 'Lampiran terlalu besar. Kirim satu format saja.');

  const sender = (await currentUser())?.primaryEmailAddress;
  if (sender?.verification?.status !== 'verified') return fail(403, 'Verifikasi email akun Anda dulu sebelum mengirim.');

  const slot = await reserve('email', userId);
  if (slot === 'user') return fail(429, `Batas ${LIMITS.email.user} email per 24 jam tercapai. Coba lagi besok.`);
  if (slot === 'site') return fail(429, 'Batas email harian situs ini tercapai. Coba lagi besok.');
  try {
    await sendSimulation(to, sender.emailAddress, attachments);
  } catch (e) {
    console.error('Gagal mengirim email', e);
    await release(slot.id);
    return fail(502, 'Email gagal dikirim. Coba lagi nanti.');
  }
  return Response.json({ ok: true });
}
