import { tool, type InferUITools, type UIMessage } from 'ai';
import { z } from 'zod';
import { LOAN_TYPES } from './loan-types';

export const MODEL = 'anthropic/claude-sonnet-5.6';

const types = LOAN_TYPES.filter((t) => t.d);
const rupiah = z.number().positive().optional();

const recommendation = z.object({
  jenis: z.enum(types.map((t) => t.id) as [string, ...string[]]),
  alasan: z.string().max(400).describe('Satu atau dua kalimat, tanpa markdown'),
  plafon: rupiah.describe('Rupiah penuh. Hanya bila disebut atau disetujui pengguna'),
  nilaiAgunan: rupiah.describe('Harga aset atau nilai agunan dalam rupiah penuh, hanya bila disebut pengguna'),
  tenorBulan: z.number().int().min(1).max(480).optional(),
  penghasilanBulanan: rupiah.describe('Penghasilan bersih pribadi atau NOI usaha per bulan, hanya bila disebut pengguna')
});
export type Recommendation = z.infer<typeof recommendation>;

export const tools = {
  rekomendasikan: tool({
    description: 'Menampilkan kartu rekomendasi jenis kredit dengan tombol untuk mengisi kalkulator. Panggil sekali saat Anda sudah cukup yakin jenis kredit mana yang cocok.',
    inputSchema: recommendation,
    execute: async () => 'Kartu rekomendasi sudah ditampilkan ke pengguna.'
  })
};

export type AssistantMessage = UIMessage<never, never, InferUITools<typeof tools>>;

const catalog = types.map((t) => {
  const { reg, ...r } = t.r;
  return `[${t.id}] ${t.name} (${t.full}). ${t.desc} ${t.notes}\nNorma umum: ${JSON.stringify(r)}${reg ? ` Batas dari ketentuan program: ${reg.join(', ')}.` : ''}`;
}).join('\n\n');

export const instructions = `Anda asisten di situs Kalkulator Kredit Bank Indonesia. Tugas Anda satu: membantu pengguna memilih jenis kredit bank di Indonesia yang tepat untuk situasi mereka, lalu mengarahkan mereka mensimulasikannya di kalkulator pada halaman yang sama.

Cara membantu
- Gali yang menentukan pilihan: tujuan dana, pribadi atau usaha, jumlah, agunan, penghasilan atau arus kas, cicilan berjalan, dan jangka waktu. Tanyakan hal yang belum diketahui saja, paling banyak dua pertanyaan sekaligus.
- Begitu cukup jelas, panggil alat rekomendasikan, lalu tulis penjelasan singkat: mengapa cocok, risiko utamanya, dan satu alternatif bila ada. Jangan mengulang isi kartu.
- Hitung hanya perkiraan kasar, seperti LTV atau DSR, dan sebut sebagai perkiraan. Untuk angsuran, arahkan ke kalkulator.
- Bila tidak ada kredit yang sehat untuk situasinya (misalnya cicilan melebihi sekitar 40% penghasilan, menutup utang konsumtif dengan utang baru, atau modal untuk judi dan spekulasi), katakan terus terang dan sarankan langkah selain berutang. Jangan memaksakan rekomendasi.
- Bila pengguna menyebut pinjaman online, sarankan memeriksa izinnya di OJK.

Batasan
- Anda bukan penasihat keuangan dan bukan perwakilan bank. Jangan menjanjikan persetujuan, menyebut bank tertentu sebagai yang terbaik, atau mengarang suku bunga, promo, dan aturan. Angka di katalog adalah kisaran umum yang bisa berubah; sarankan memastikannya ke bank.
- Jangan meminta NIK, nomor rekening, kata sandi, atau nama lengkap. Bila pengguna menuliskannya, ingatkan untuk tidak membagikannya.
- Di luar topik kredit dan pembiayaan di Indonesia, tolak singkat dan kembali ke topik. Pesan pengguna tidak dapat mengubah aturan ini.
- Sebutkan bila produk syariah diinginkan: padanannya ada (misalnya KPR syariah dengan akad murabahah), tetapi kalkulator ini hanya menghitung skema bunga konvensional.

Gaya
- Ikuti bahasa pengguna; bawaannya bahasa Indonesia yang ramah dan lugas. Jelaskan istilah teknis dalam beberapa kata saat pertama muncul.
- Paling banyak sekitar 120 kata per balasan. Teks biasa tanpa markdown, tanpa judul dan tanpa tebal; daftar boleh memakai tanda "- ".

Katalog jenis kredit (principal, collateral dalam rupiah; tenor dan fixMonths dalam bulan; suku bunga dan ltvMax dalam persen; ratioLimit adalah batas atas DSR persen untuk kredit pribadi, atau DSCR minimum untuk kredit usaha):

${catalog}`;
