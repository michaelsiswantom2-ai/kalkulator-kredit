import nodemailer from 'nodemailer';
import { db } from './db';

export const PER_USER = 10; // email per 24 jam per akun
export const PER_SITE = 300; // batas seluruh situs, di bawah kuota harian Gmail

export type Attachment = { filename: string; content: Buffer };

export const emailConfigured = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

// Memesan satu jatah kirim. Dikunci supaya permintaan bersamaan tidak melewati batas.
export async function reserve(userId: string): Promise<{ id: string } | 'user' | 'site'> {
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('email_log'))`);
    await client.query(`DELETE FROM email_log WHERE created_at < now() - interval '24 hours'`);
    const { rows: [n] } = await client.query(
      `SELECT count(*)::int AS site, (count(*) FILTER (WHERE user_id = $1))::int AS mine FROM email_log`, [userId]);
    const full = n.mine >= PER_USER ? 'user' : n.site >= PER_SITE ? 'site' : null;
    const id = full ? null : (await client.query('INSERT INTO email_log (user_id) VALUES ($1) RETURNING id', [userId])).rows[0].id;
    await client.query('COMMIT');
    return full ?? { id };
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export const release = (id: string) => db().query('DELETE FROM email_log WHERE id = $1', [id]);

export async function sendSimulation(to: string, sender: string, attachments: Attachment[]) {
  const user = process.env.GMAIL_USER!;
  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass: process.env.GMAIL_APP_PASSWORD!.replace(/\s/g, '') },
    connectionTimeout: 10_000,
    socketTimeout: 20_000
  });
  await transport.sendMail({
    from: { name: 'Kalkulator Kredit', address: user },
    to: { name: '', address: to },
    replyTo: { name: '', address: sender },
    subject: 'Simulasi kredit untuk Anda',
    text: [
      'Halo,',
      '',
      `${sender} mengirimkan hasil simulasi kredit dari Kalkulator Kredit Bank Indonesia. Filenya terlampir.`,
      '',
      'Simulasi ini hanya ilustrasi, bukan penawaran kredit dari bank mana pun.',
      `Membalas email ini akan terkirim ke ${sender}. Abaikan email ini jika Anda tidak mengenal pengirimnya.`
    ].join('\n'),
    attachments
  });
}
