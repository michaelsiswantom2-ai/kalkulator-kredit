import nodemailer from 'nodemailer';

export type Attachment = { filename: string; content: Buffer };

export const emailConfigured = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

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
