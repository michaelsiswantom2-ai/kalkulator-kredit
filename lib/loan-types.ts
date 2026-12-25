// Jenis kredit: nilai tipikal (d) dan norma persetujuan umum (r). Dipakai kalkulator dan asisten AI.
// r.reg = field yang batasnya berasal dari ketentuan program/regulasi.
type Range = [number | null, number | null];

export type LoanType = {
  id: string;
  name: string;
  full: string;
  basis: 'dsr' | 'dscr' | null;
  desc: string;
  notes: string;
  d: (Record<string, number | string> & { scheme: string; graceType: string; tenor: number; fixMonths: number }) | null;
  r: {
    principal?: Range; tenor?: Range; fixRate?: Range; floatRate?: Range;
    fixMonthsMax?: number; fixedOnly?: boolean; graceMax?: number; ltvMax?: number; collateral?: boolean;
    ratioLimit?: number; schemes?: string[]; provisiMax?: number; adminMax?: number; reg?: string[];
  };
};

export const LOAN_TYPES: LoanType[] = [
  {
    id: 'kpr', name: 'KPR', full: 'Kredit Pemilikan Rumah / Apartemen', basis: 'dsr',
    desc: 'Pembelian rumah tapak atau apartemen dengan agunan properti yang dibeli. Umumnya bunga fixed promo 1–5 tahun, lalu floating mengikuti suku bunga dasar bank.',
    notes: 'LTV/FTV mengikuti kebijakan makroprudensial BI (sempat direlaksasi hingga 100%), tetapi bank umumnya tetap meminta uang muka 10–20%. Usia debitur saat lunas umumnya ≤ 55–65 tahun.',
    d: { principal: 800e6, collateral: 1e9, tenor: 240, fixRate: 4.75, fixMonths: 36, floatRate: 11.25, grace: 0, graceType: 'io', extra: 0, provisi: 1, admin: 500e3, scheme: 'anuitas', ratio: 35, income: 25e6 },
    r: { principal: [100e6, null], tenor: [12, 360], fixRate: [2.5, 9], floatRate: [9, 14], fixMonthsMax: 120, graceMax: 0, ltvMax: 90, collateral: true, ratioLimit: 40, schemes: ['anuitas'], provisiMax: 1.5 }
  },
  {
    id: 'flpp', name: 'KPR Subsidi', full: 'KPR Sejahtera FLPP (subsidi pemerintah)', basis: 'dsr',
    desc: 'KPR bersubsidi untuk masyarakat berpenghasilan rendah: bunga tetap 5% sepanjang tenor, uang muka mulai 1%, tenor maksimal 20 tahun.',
    notes: 'Batas harga rumah dan batas penghasilan debitur ditetapkan pemerintah per wilayah dan diperbarui berkala; batas plafon di sini (± Rp 240 jt) mengikuti batas harga tertinggi dan bersifat perkiraan.',
    d: { principal: 175e6, collateral: 185e6, tenor: 240, fixRate: 5, fixMonths: 240, floatRate: 5, grace: 0, graceType: 'io', extra: 0, provisi: 0, admin: 0, scheme: 'anuitas', ratio: 35, income: 6e6 },
    r: { principal: [null, 240e6], tenor: [12, 240], fixRate: [5, 5], fixedOnly: true, graceMax: 0, ltvMax: 99, collateral: true, ratioLimit: 40, schemes: ['anuitas'], reg: ['principal', 'tenor', 'fixRate', 'fixMonths', 'ltv'] }
  },
  {
    id: 'refi', name: 'Refinancing', full: 'Kredit Refinancing / Take Over (beragun properti)', basis: 'dsr',
    desc: 'Pengalihan kredit dari bank lain (take over) atau pencairan dana dari properti yang sudah dimiliki (cash-out refinancing).',
    notes: 'Agunan dinilai ulang (appraisal) sehingga LTV lebih konservatif (umumnya ≤ 60–70%). Perhitungkan penalti pelunasan di bank asal dan biaya roya/APHT.',
    d: { principal: 2e9, collateral: 3.5e9, tenor: 120, fixRate: 6.75, fixMonths: 24, floatRate: 11.75, grace: 0, graceType: 'io', extra: 0, provisi: 1, admin: 1e6, scheme: 'anuitas', ratio: 35, income: 80e6 },
    r: { principal: [100e6, null], tenor: [12, 180], fixRate: [4.5, 10], floatRate: [10, 14], fixMonthsMax: 60, graceMax: 0, ltvMax: 70, collateral: true, ratioLimit: 40, schemes: ['anuitas', 'efektif'], provisiMax: 1.5 }
  },
  {
    id: 'kmk', name: 'KMK', full: 'Kredit Modal Kerja', basis: 'dscr',
    desc: 'Pembiayaan kebutuhan modal kerja usaha (persediaan, piutang, operasional). Bisa berupa rekening koran 12 bulan (bunga saja) atau angsuran tetap hingga 3–5 tahun.',
    notes: 'Kelayakan dinilai dari arus kas usaha (DSCR) dan siklus konversi kas. Bank umumnya meminta agunan dengan nilai ≥ 125% plafon (LTV ≤ 80%).',
    d: { principal: 5e9, collateral: 7e9, tenor: 36, fixRate: 10.5, fixMonths: 36, floatRate: 10.5, grace: 0, graceType: 'io', extra: 0, provisi: 1, admin: 2.5e6, scheme: 'efektif', ratio: 1.25, income: 250e6 },
    r: { principal: [50e6, null], tenor: [3, 60], fixRate: [8, 13], floatRate: [8.5, 14], graceMax: 6, ltvMax: 80, collateral: true, ratioLimit: 1.25, schemes: ['efektif', 'anuitas'], provisiMax: 1.5 }
  },
  {
    id: 'ki', name: 'Kredit Investasi', full: 'Kredit Investasi (KI)', basis: 'dscr',
    desc: 'Pembiayaan barang modal: mesin, pabrik, ekspansi usaha. Masa tenggang diberikan selama konstruksi hingga proyek berproduksi.',
    notes: 'Debitur umumnya wajib self-financing minimal ± 30% dari nilai proyek (LTV ≤ 70%). DSCR proyeksi minimal ± 1,25x.',
    d: { principal: 20e9, collateral: 30e9, tenor: 84, fixRate: 9.75, fixMonths: 24, floatRate: 11, grace: 12, graceType: 'io', extra: 0, provisi: 1, admin: 5e6, scheme: 'efektif', ratio: 1.25, income: 650e6 },
    r: { principal: [500e6, null], tenor: [12, 180], fixRate: [8, 12.5], floatRate: [9, 14], graceMax: 24, ltvMax: 70, collateral: true, ratioLimit: 1.25, schemes: ['efektif', 'anuitas'], provisiMax: 1.5 }
  },
  {
    id: 'kip', name: 'KI Properti', full: 'Kredit Investasi Properti (properti komersial / sewaan)', basis: 'dscr',
    desc: 'Pembelian ruko, gudang, kantor, kos-kosan atau properti sewaan lain dengan sumber pembayaran dari pendapatan sewa.',
    notes: 'Diuji dengan DSCR atas NOI sewa (umumnya ≥ 1,25–1,35x). LTV lebih konservatif dibanding KPR hunian (umumnya 60–70%).',
    d: { principal: 7e9, collateral: 10e9, tenor: 120, fixRate: 8.75, fixMonths: 24, floatRate: 11.5, grace: 0, graceType: 'io', extra: 0, provisi: 1, admin: 2.5e6, scheme: 'anuitas', ratio: 1.3, income: 130e6 },
    r: { principal: [500e6, null], tenor: [12, 180], fixRate: [6, 11], floatRate: [9.5, 14], fixMonthsMax: 60, graceMax: 6, ltvMax: 70, collateral: true, ratioLimit: 1.25, schemes: ['anuitas', 'efektif'], provisiMax: 1.5 }
  },
  {
    id: 'kur', name: 'KUR', full: 'Kredit Usaha Rakyat (subsidi bunga pemerintah)', basis: 'dscr',
    desc: 'Kredit modal kerja/investasi untuk UMKM dengan subsidi bunga: 6% p.a. efektif untuk debitur baru (berjenjang hingga ± 9% untuk debitur berulang), plafon KUR Kecil hingga Rp 500 jt.',
    notes: 'Tanpa biaya provisi dan administrasi. KUR ≤ Rp 100 jt tidak wajib agunan tambahan. Tenor umumnya ≤ 3–4 tahun (modal kerja) atau ≤ 5 tahun (investasi).',
    d: { principal: 200e6, collateral: 250e6, tenor: 36, fixRate: 6, fixMonths: 36, floatRate: 6, grace: 0, graceType: 'io', extra: 0, provisi: 0, admin: 0, scheme: 'efektif', ratio: 1.2, income: 15e6 },
    r: { principal: [null, 500e6], tenor: [6, 60], fixRate: [6, 9], fixedOnly: true, graceMax: 12, ratioLimit: 1.2, schemes: ['efektif', 'anuitas'], provisiMax: 0, adminMax: 0, reg: ['principal', 'fixRate', 'provisi', 'admin'] }
  },
  {
    id: 'kkb', name: 'KKB', full: 'Kredit Kendaraan Bermotor', basis: 'dsr',
    desc: 'Pembelian mobil/motor dengan agunan BPKB kendaraan. Suku bunga lazim dinyatakan flat per tahun dan tetap sepanjang tenor.',
    notes: 'Uang muka umumnya 20–30% (LTV ≤ 70–80%), dapat lebih rendah untuk kendaraan listrik sesuai relaksasi BI. Biasanya disertai asuransi kendaraan dan jiwa.',
    d: { principal: 300e6, collateral: 400e6, tenor: 48, fixRate: 4.5, fixMonths: 48, floatRate: 4.5, grace: 0, graceType: 'io', extra: 0, provisi: 0, admin: 1.5e6, scheme: 'flat', ratio: 35, income: 25e6 },
    r: { principal: [10e6, null], tenor: [12, 60], fixRate: [2.5, 8], fixedOnly: true, graceMax: 0, ltvMax: 80, collateral: true, ratioLimit: 40, schemes: ['flat', 'anuitas'], provisiMax: 1 }
  },
  {
    id: 'kta', name: 'KTA', full: 'Kredit Tanpa Agunan / Multiguna', basis: 'dsr',
    desc: 'Kredit konsumtif tanpa agunan. Plafon dibatasi kelipatan gaji (umumnya 2–5× gaji, maks. ± Rp 300 jt) dengan bunga lebih tinggi (± 1–1,75% flat per bulan).',
    notes: 'Kelayakan sangat ditentukan DSR dan riwayat SLIK OJK. Provisi umumnya 1–3% dipotong saat pencairan.',
    d: { principal: 100e6, collateral: 0, tenor: 36, fixRate: 12, fixMonths: 36, floatRate: 12, grace: 0, graceType: 'io', extra: 0, provisi: 2, admin: 0, scheme: 'flat', ratio: 30, income: 15e6 },
    r: { principal: [5e6, 300e6], tenor: [12, 60], fixRate: [8, 21], fixedOnly: true, graceMax: 0, ratioLimit: 35, schemes: ['flat', 'anuitas'], provisiMax: 3 }
  },
  {
    id: 'custom', name: 'Kustom', full: 'Kustom (tanpa norma jenis kredit)', basis: null,
    desc: 'Atur semua parameter bebas. Hanya pemeriksaan umum yang berlaku (LTV > 100%, DSCR < 1,0x, DSR > 50%, bunga 0%).',
    notes: '',
    d: null,
    r: {}
  }
];
