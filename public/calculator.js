// Logika kalkulator (tanpa framework). components/Calculator.tsx memanggil initKreditCalc()
// satu kali untuk setiap markup yang terpasang, dan memanggil fungsi kembaliannya saat dilepas.
window.initKreditCalc = function initKreditCalc() {
  const $ = (id) => document.getElementById(id);

  // ---------------------------------------------------------------
  // Jenis kredit: nilai default (d) & norma persetujuan umum (r)
  // r.reg = field yang batasnya berasal dari ketentuan program/regulasi
  // ---------------------------------------------------------------
  const TYPES = [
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
  const TYPE = Object.fromEntries(TYPES.map(t => [t.id, t]));
  const SCHEMES = {
    anuitas: { name: 'Anuitas', color: '#2563eb', fill: 'rgba(37,99,235,.10)' },
    efektif: { name: 'Efektif', color: '#059669', fill: 'rgba(5,150,105,.10)' },
    flat:    { name: 'Flat',    color: '#9333ea', fill: 'rgba(147,51,234,.10)' }
  };

  // Field definitions
  const F = {
    principal:  { kind: 'money', log: [6, 12] },
    collateral: { kind: 'money', log: [6, 12] },
    extra:      { kind: 'money', log: [5, 11] },
    admin:      { kind: 'money', log: [4, 9] },
    income:     { kind: 'money', log: [6, 11] },
    tenor:      { kind: 'int', base: 360 },
    fixMonths:  { kind: 'int', base: 360 },
    grace:      { kind: 'int', base: 359 },
    fixRate:    { kind: 'dec', dp: 4, base: 30 },
    floatRate:  { kind: 'dec', dp: 4, base: 30 },
    provisi:    { kind: 'dec', dp: 2, base: 5 },
    ratio:      { kind: 'dec', dp: 2 }
  };

  // ---------------- Formatting helpers ----------------
  // Mata uang populer dunia: [kode, nama, locale format]
  const CURRENCIES = [
    ['IDR', 'Rupiah Indonesia', 'id-ID'],
    ['USD', 'Dolar Amerika Serikat', 'en-US'],
    ['EUR', 'Euro', 'de-DE'],
    ['JPY', 'Yen Jepang', 'ja-JP'],
    ['GBP', 'Pound Sterling Inggris', 'en-GB'],
    ['CNY', 'Yuan Tiongkok', 'zh-CN'],
    ['SGD', 'Dolar Singapura', 'en-SG'],
    ['MYR', 'Ringgit Malaysia', 'ms-MY'],
    ['AUD', 'Dolar Australia', 'en-AU'],
    ['CAD', 'Dolar Kanada', 'en-CA'],
    ['CHF', 'Franc Swiss', 'de-CH'],
    ['HKD', 'Dolar Hong Kong', 'en-HK'],
    ['KRW', 'Won Korea Selatan', 'ko-KR'],
    ['INR', 'Rupee India', 'en-IN'],
    ['SAR', 'Riyal Arab Saudi', 'en-US'],
    ['THB', 'Baht Thailand', 'th-TH']
  ];
  const CUR = Object.fromEntries(CURRENCIES.map(([code, name, loc]) => {
    const parts = new Intl.NumberFormat(loc).formatToParts(1234567.5);
    const sym = new Intl.NumberFormat(loc, { style: 'currency', currency: code }).formatToParts(0).find(q => q.type === 'currency').value;
    return [code, {
      code, name, loc, sym,
      t: (parts.find(q => q.type === 'group') || { value: ',' }).value,
      d: (parts.find(q => q.type === 'decimal') || { value: '.' }).value
    }];
  }));
  $('currency').innerHTML = CURRENCIES.map(([c, n]) => `<option value="${c}"${c === 'IDR' ? ' selected' : ''}>${c} (${CUR[c].sym}) · ${n}</option>`).join('');
  let codeMode = false; // true saat membuat PDF: pakai kode mata uang (font PDF tidak punya semua simbol)
  const cur = () => CUR[$('currency').value] || CUR.IDR;
  const isIDR = () => cur().code === 'IDR';
  const seps = () => ({ t: cur().t, d: cur().d });
  const group = (digits, t) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, t);
  const locale = () => cur().loc;
  const curPrefix = () => {
    const c = cur();
    if (codeMode) return c.code + ' ';
    if (c.code === 'IDR') return 'Rp ';
    return c.sym + (/[A-Za-z.]$/.test(c.sym) ? ' ' : '');
  };

  const fmtMoney = (num) => {
    const safe = Number.isFinite(num) ? num : 0;
    return new Intl.NumberFormat(locale(), {
      style: 'currency', currency: cur().code, currencyDisplay: codeMode ? 'code' : 'symbol',
      minimumFractionDigits: 0, maximumFractionDigits: 0
    }).format(safe);
  };
  const fmtNum = (v, dp = 2) => new Intl.NumberFormat(locale(), { minimumFractionDigits: 0, maximumFractionDigits: dp }).format(v);
  const fmtPct = (v, dp = 2) => fmtNum(v, dp) + '%';
  const fmtX = (v) => new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v) + 'x';
  const abbr = (v) => {
    const a = Math.abs(v), idr = isIDR(), p = curPrefix();
    const u = idr ? [[1e12, ' T'], [1e9, ' M'], [1e6, ' jt'], [1e3, ' rb']] : [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
    for (const [d, s] of u) if (a >= d) return p + fmtNum(v / d, 2) + s;
    return p + fmtNum(v, 0);
  };
  const yrs = (m) => {
    const y = m / 12;
    return fmtNum(y, 2) + ' thn';
  };

  const fmtField = (key, v) => {
    const f = F[key];
    if (f.kind === 'money') return group(String(Math.max(0, Math.round(v))), seps().t);
    if (f.kind === 'int') return String(Math.max(0, Math.round(v)));
    return String(+(+v).toFixed(f.dp)).replace('.', seps().d);
  };
  const readField = (key) => {
    const f = F[key], s = $('in-' + key).value;
    if (f.kind === 'dec') { const v = parseFloat(s.replace(/,/g, '.')); return Number.isFinite(v) ? v : 0; }
    const v = parseInt(s.replace(/\D/g, ''), 10);
    return Number.isFinite(v) ? v : 0;
  };
  const setField = (key, v) => { $('in-' + key).value = fmtField(key, v); };

  // Sanitize typed text, keep caret in place
  function sanitize(el, key) {
    const f = F[key], { t, d } = seps();
    const v = el.value;
    const caret = el.selectionStart ?? v.length;
    const isKeep = f.kind === 'dec' ? (c) => /[0-9.,]/.test(c) : (c) => /[0-9]/.test(c);
    const before = [...v.slice(0, caret)].filter(isKeep).length;
    let out;
    if (f.kind === 'dec') {
      let s = v.replace(/,/g, '.').replace(/[^0-9.]/g, '');
      const i = s.indexOf('.');
      if (i >= 0) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, '').slice(0, f.dp);
      s = s.replace(/^0+(?=\d)/, '');
      out = s.replace('.', d);
    } else {
      const s = v.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
      out = f.kind === 'money' ? group(s, t) : s;
    }
    if (out !== v) {
      el.value = out;
      let seen = 0, pos = out.length;
      for (let i = 0; i < out.length; i++) {
        if (seen === before) { pos = i; break; }
        if (isKeep(out[i]) && (f.kind === 'dec' || out[i] !== t)) seen++;
      }
      try { el.setSelectionRange(pos, pos); } catch (e) { /* not focusable */ }
    }
  }

  // Log slider mapping (0 → 0, else 10^a … 10^b, rounded to 2 significant digits)
  const logToVal = (p, [a, b]) => {
    p = +p;
    if (p <= 0) return 0;
    const v = Math.pow(10, a + (b - a) * p / 1000);
    const m = Math.pow(10, Math.floor(Math.log10(v)) - 1);
    return Math.round(v / m) * m;
  };
  const valToLog = (v, [a, b]) => v <= 0 ? 0 : Math.min(1000, Math.max(1, Math.round((Math.log10(v) - a) / (b - a) * 1000)));

  function syncSlider(key, v) {
    const f = F[key], sl = $('sl-' + key);
    if (!sl) return;
    if (f.log) { sl.value = valToLog(v, f.log); return; }
    const min = parseFloat(sl.min);
    if (f.base != null) {
      const base = key === 'fixMonths' ? Math.max(1, readField('tenor')) : f.base;
      sl.max = Math.max(base, v);
    }
    sl.value = Math.min(Math.max(v, min), parseFloat(sl.max));
  }

  // ---------------- Amortization engine ----------------
  function simulate(x, scheme, extra) {
    const n = x.tenor;
    const g = x.graceEff;
    const remN = n - g;
    const fixM = Math.max(0, Math.round(x.fixMonths));
    const rateAt = (m) => (m <= fixM ? x.fixRate : x.floatRate);
    let bal = x.principal, cum = 0;
    const rows = [];

    for (let m = 1; m <= g; m++) {
      const ra = rateAt(m), r = ra / 1200, it = bal * r;
      let pay = 0;
      if (x.graceType === 'io') pay = it; else bal += it;
      cum += it;
      rows.push({ m, phase: x.graceType === 'io' ? 'Tenggang (IO)' : 'Tenggang (Kap.)', grace: true, rate: ra, sched: pay, extra: 0, pay, prin: 0, int: it, bal, cum });
    }

    const base = bal;
    const fixedPrin = base / remN;
    let pmt = 0, prevRate = null, firstFloat = null;
    for (let m = g + 1; m <= n; m++) {
      if (bal <= 0.005) break;
      const ra = rateAt(m), r = ra / 1200;
      let it, sp;
      if (scheme === 'anuitas') {
        if (ra !== prevRate) {
          const k = n - m + 1;
          pmt = r > 0 ? bal * r / (1 - Math.pow(1 + r, -k)) : bal / k;
        }
        it = bal * r;
        sp = Math.max(0, pmt - it);
      } else if (scheme === 'efektif') {
        it = bal * r;
        sp = fixedPrin;
      } else {
        it = base * r;
        sp = fixedPrin;
      }
      if (prevRate !== null && ra !== prevRate && firstFloat === null) firstFloat = m;
      prevRate = ra;
      if (m === n || sp > bal) sp = bal;
      const ex = Math.min(extra, Math.max(0, bal - sp));
      const sched = sp + it;
      bal = bal - sp - ex;
      if (bal < 0.005) bal = 0;
      cum += it;
      rows.push({ m, phase: m <= fixM ? 'Fixed' : 'Floating', grace: false, rate: ra, sched, extra: ex, pay: sched + ex, prin: sp + ex, int: it, bal, cum });
    }

    const amort = rows.filter(r => !r.grace);
    const totalPay = rows.reduce((a, r) => a + r.pay, 0);

    // Peak 12-month window
    const win = Math.min(12, rows.length);
    let peak12 = 0, peak12Start = 1;
    for (let i = 0; i + win <= rows.length; i++) {
      let s = 0;
      for (let j = i; j < i + win; j++) s += rows[j].pay;
      if (s > peak12) { peak12 = s; peak12Start = i + 1; }
    }

    // Yearly aggregation
    const yearly = [];
    for (const row of rows) {
      const y = Math.ceil(row.m / 12);
      let yr = yearly[yearly.length - 1];
      if (!yr || yr.year !== y) {
        yr = { year: y, months: 0, grace: 0, pay: 0, prin: 0, int: 0, bal: 0, cum: 0, rmin: Infinity, rmax: -Infinity };
        yearly.push(yr);
      }
      yr.months++;
      if (row.grace) yr.grace++;
      yr.pay += row.pay; yr.prin += row.prin; yr.int += row.int;
      yr.bal = row.bal; yr.cum = row.cum;
      yr.rmin = Math.min(yr.rmin, row.rate); yr.rmax = Math.max(yr.rmax, row.rate);
    }

    // Cost of credit (IRR incl. provisi & admin), nominal annual = monthly IRR × 12
    const fees = x.principal * x.provisi / 100 + x.admin;
    const irr = solveIRR(x.principal - fees, rows.map(r => r.pay));

    return {
      scheme, rows, yearly, amort,
      totalInt: cum, totalPay, fees,
      payoff: rows.length,
      endBal: rows.length ? rows[rows.length - 1].bal : x.principal,
      first: amort[0] || null,
      last: amort[amort.length - 1] || null,
      peak: rows.reduce((a, r) => Math.max(a, r.pay), 0),
      peakRow: rows.reduce((best, r) => (!best || r.pay > best.pay ? r : best), null),
      minAmort: amort.length ? amort.reduce((a, r) => Math.min(a, r.pay), Infinity) : 0,
      peak12, peak12Start, win,
      base, fixedPrin, firstFloat, irr
    };
  }

  function solveIRR(net0, pays) {
    if (!(net0 > 0) || !pays.length) return null;
    const pv = (i) => { let s = 0, d = 1; for (const p of pays) { d /= (1 + i); s += p * d; } return s; };
    if (pv(0) <= net0) return 0;
    let lo = 0, hi = 1;
    if (pv(hi) > net0) return null;
    for (let k = 0; k < 80; k++) {
      const mid = (lo + hi) / 2;
      if (pv(mid) > net0) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2 * 12 * 100;
  }

  // ---------------- Read state ----------------
  const MAX_TENOR = 1200; // bulan; tenor tanpa batas akan membuat browser macet
  const radio = (name) => document.querySelector(`input[name="${name}"]:checked`).value;

  function readAll() {
    const x = {};
    for (const k in F) x[k] = readField(k);
    x.tenor = Math.min(MAX_TENOR, Math.max(1, Math.round(x.tenor)));
    x.grace = Math.max(0, Math.round(x.grace));
    x.graceEff = Math.min(x.grace, x.tenor - 1);
    x.graceCapped = x.grace > x.tenor - 1;
    x.fixMonths = Math.max(0, Math.round(x.fixMonths));
    x.hasFloat = x.fixMonths < x.tenor;
    x.graceType = $('grace-type').value;
    x.scheme = radio('scheme');
    x.basis = radio('basis');
    x.type = radio('ltype');
    return x;
  }

  // ---------------- Rule checks ----------------
  function check(T, x, con) {
    const W = [];
    const r = T.r || {};
    const reg = new Set(r.reg || []);
    const add = (fields, msg, sev) => {
      fields = [].concat(fields);
      W.push({ fields, msg, sev: sev || (reg.has(fields[0]) ? 'reg' : 'typ') });
    };
    const nm = T.id === 'custom' ? 'kredit ini' : T.name;
    const rateWord = x.scheme === 'flat' ? 'flat' : 'efektif';

    // Plafon
    if (x.principal <= 0) add('principal', 'Plafon Rp 0 — belum ada kredit yang dihitung.', 'info');
    if (r.principal) {
      const [lo, hi] = r.principal;
      if (lo != null && x.principal > 0 && x.principal < lo) add('principal', `Plafon ${abbr(x.principal)} di bawah plafon minimum umum ${nm} (${abbr(lo)}).`);
      if (hi != null && x.principal > hi) add('principal', `Plafon ${abbr(x.principal)} melebihi batas ${nm} (${abbr(hi)}).`);
    }

    // Agunan & LTV
    const ltv = x.collateral > 0 ? x.principal / x.collateral * 100 : null;
    if (r.collateral && !(x.collateral > 0)) add('collateral', `${nm} umumnya mensyaratkan agunan; nilai agunan belum diisi sehingga LTV tidak dapat diuji.`);
    if (ltv != null) {
      if (ltv > 100) add(['collateral', 'principal'], `LTV ${fmtPct(ltv, 1)}: plafon melebihi nilai agunan — praktis tidak akan disetujui bank.`, 'reg');
      else if (r.ltvMax && ltv > r.ltvMax) add(['collateral', 'principal'], `LTV ${fmtPct(ltv, 1)} melebihi batas umum ${nm} (≤ ${r.ltvMax}%), artinya uang muka / self-financing hanya ${fmtPct(100 - ltv, 1)}.`, reg.has('ltv') ? 'reg' : 'typ');
    }

    // Tenor
    if (r.tenor) {
      const [lo, hi] = r.tenor;
      if (x.tenor > hi) add('tenor', `Tenor ${x.tenor} bln (${yrs(x.tenor)}) melebihi tenor maksimum umum ${nm} (${hi} bln / ${yrs(hi)}).`);
      if (x.tenor < lo) add('tenor', `Tenor ${x.tenor} bln lebih pendek dari tenor minimum umum ${nm} (${lo} bln).`);
    }

    // Suku bunga
    if (x.fixRate === 0 || (x.hasFloat && x.floatRate === 0)) add(x.fixRate === 0 ? 'fixRate' : 'floatRate', 'Suku bunga 0% — tidak realistis untuk kredit bank komersial.', 'info');
    if (r.fixRate) {
      const [lo, hi] = r.fixRate;
      const range = lo === hi ? `${fmtPct(lo)}` : `${fmtPct(lo)}–${fmtPct(hi)}`;
      if (x.fixRate < lo) add('fixRate', `Suku bunga ${fmtPct(x.fixRate)} di bawah kisaran ${nm} (${range} ${rateWord} p.a.).`);
      else if (x.fixRate > hi) add('fixRate', `Suku bunga ${fmtPct(x.fixRate)} di atas kisaran ${nm} (${range} ${rateWord} p.a.).`);
    }
    if (r.fixedOnly && x.hasFloat) add('fixMonths', `${nm} umumnya memakai bunga tetap sepanjang tenor; masa fixed ${x.fixMonths} bln < tenor ${x.tenor} bln memunculkan periode floating.`);
    if (x.hasFloat && r.floatRate) {
      const [lo, hi] = r.floatRate;
      if (x.floatRate < lo) add('floatRate', `Floating ${fmtPct(x.floatRate)} di bawah kisaran floating umum ${nm} (${fmtPct(lo)}–${fmtPct(hi)}) — simulasi berisiko terlalu optimis.`);
      else if (x.floatRate > hi) add('floatRate', `Floating ${fmtPct(x.floatRate)} di atas kisaran floating umum ${nm} (${fmtPct(lo)}–${fmtPct(hi)}).`);
    }
    if (r.fixMonthsMax != null && Math.min(x.fixMonths, x.tenor) > r.fixMonthsMax) add('fixMonths', `Masa bunga fixed ${Math.min(x.fixMonths, x.tenor)} bln (${yrs(Math.min(x.fixMonths, x.tenor))}) lebih panjang dari yang lazim ditawarkan untuk ${nm} (≤ ${r.fixMonthsMax} bln).`);

    // Grace
    if (x.graceCapped) add('grace', `Masa tenggang ${x.grace} bln ≥ tenor; dipakai ${x.graceEff} bln.`, 'info');
    if (r.graceMax != null && x.graceEff > r.graceMax) {
      add('grace', r.graceMax === 0
        ? `${nm} umumnya tidak memberikan masa tenggang (grace period ${x.graceEff} bln).`
        : `Masa tenggang ${x.graceEff} bln melebihi batas umum ${nm} (≤ ${r.graceMax} bln).`);
    }
    if (x.graceEff > 0 && x.graceType === 'cap' && T.id !== 'custom') add('grace', 'Grace kapitalisasi (bunga ditambahkan ke pokok) jarang disetujui bank; umumnya debitur tetap membayar bunga selama masa tenggang.');

    // Skema
    if (r.schemes && !r.schemes.includes(x.scheme)) add('scheme', `Skema ${SCHEMES[x.scheme].name} tidak lazim untuk ${nm}; bank umumnya memakai ${r.schemes.map(s => SCHEMES[s].name).join(' / ')}.`);
    if (x.scheme === 'flat' && (!r.schemes || !r.schemes.includes('flat'))) {
      // nothing extra
    }

    // Biaya
    if (r.provisiMax != null && x.provisi > r.provisiMax) add('provisi', r.provisiMax === 0 ? `${nm} tidak mengenakan biaya provisi.` : `Provisi ${fmtPct(x.provisi)} di atas kebiasaan ${nm} (≤ ${fmtPct(r.provisiMax)}).`);
    if (r.adminMax != null && x.admin > r.adminMax) add('admin', `${nm} tidak mengenakan biaya administrasi.`);

    // Rasio kelayakan (target)
    const peak = con.peak;
    if (x.basis === 'dsr') {
      const lim = r.ratioLimit && T.basis === 'dsr' ? r.ratioLimit : 50;
      if (x.ratio > lim) add('ratio', `Batas DSR ${fmtPct(x.ratio, 1)} lebih longgar dari praktik umum ${T.basis === 'dsr' ? nm : 'perbankan'} (≤ ${lim}% penghasilan).`, x.ratio > 50 ? 'reg' : 'typ');
      if (T.basis === 'dscr') add('ratio', `${nm} umumnya dinilai dengan DSCR (arus kas usaha), bukan DSR.`);
    } else {
      const lim = r.ratioLimit && T.basis === 'dscr' ? r.ratioLimit : 1.0;
      if (x.ratio < 1) add('ratio', `Target DSCR ${fmtX(x.ratio)} < 1,00x berarti arus kas tidak cukup menutup angsuran.`, 'reg');
      else if (x.ratio < lim) add('ratio', `Target DSCR ${fmtX(x.ratio)} di bawah batas minimum umum ${nm} (≥ ${fmtX(lim)}).`);
      if (T.basis === 'dsr') add('ratio', `${nm} umumnya dinilai dengan DSR (rasio angsuran terhadap penghasilan), bukan DSCR.`);
    }

    // Rasio aktual
    if (x.income > 0 && peak > 0) {
      if (x.basis === 'dsr') {
        const dsr = peak / x.income * 100;
        if (dsr > x.ratio) add('income', `DSR aktual ${fmtPct(dsr, 1)} (angsuran tertinggi ${abbr(peak)} ÷ penghasilan ${abbr(x.income)}) melebihi batas ${fmtPct(x.ratio, 1)}.`, dsr > 50 ? 'reg' : 'typ');
      } else {
        const d = x.income / peak;
        if (d < x.ratio) add('income', `DSCR aktual ${fmtX(d)} (NOI ${abbr(x.income)} ÷ angsuran tertinggi ${abbr(peak)}) di bawah target ${fmtX(x.ratio)}.`, d < 1 ? 'reg' : 'typ');
      }
    } else if (!(x.income > 0)) {
      add('income', `Isi ${x.basis === 'dsr' ? 'penghasilan bersih' : 'NOI'} bulanan untuk menguji kelayakan ${x.basis.toUpperCase()}.`, 'info');
    }

    if (x.extra > 0) add('extra', 'Pelunasan sebagian di luar jadwal umumnya dikenai penalti (± 1–3% dari nilai pelunasan, terutama di masa fixed); penalti tidak dihitung di sini.', 'info');
    if (x.hasFloat && x.fixMonths > 0 && x.floatRate < x.fixRate && T.id !== 'custom') add('floatRate', 'Floating lebih rendah dari bunga fixed — kebalikan dari pola umum (promo fixed lalu floating lebih tinggi).', 'info');

    return W;
  }

  // ---------------- UI: type picker ----------------
  $('type-grid').innerHTML = TYPES.map((t, i) => `
    <label><input type="radio" name="ltype" id="lt-${t.id}" value="${t.id}"${i === 0 ? ' checked' : ''}>
      <span class="chip"><b>${t.name}</b><small>${t.full}</small></span></label>`).join('');

  function renderTypeInfo(T) {
    const r = T.r;
    const reg = new Set(r.reg || []);
    const norms = [];
    const c = (field, text) => norms.push(`<span class="${reg.has(field) ? 'reg' : ''}">${text}</span>`);
    if (r.principal) {
      const [lo, hi] = r.principal;
      c('principal', hi != null ? `Plafon ≤ ${abbr(hi)}` : `Plafon ≥ ${abbr(lo)}`);
    }
    if (r.tenor) c('tenor', `Tenor ${r.tenor[0]}–${r.tenor[1]} bln (≤ ${fmtNum(r.tenor[1] / 12, 1)} thn)`);
    if (r.fixRate) {
      const w = T.d && T.d.scheme === 'flat' ? 'flat' : 'p.a.';
      c('fixRate', r.fixRate[0] === r.fixRate[1] ? `Bunga ${fmtPct(r.fixRate[0])} ${w}` : `Bunga ${r.fixedOnly ? '' : 'fixed '}${fmtNum(r.fixRate[0])}–${fmtPct(r.fixRate[1])} ${w}`);
    }
    if (r.fixedOnly) c('fixMonths', 'Tetap sepanjang tenor');
    if (r.floatRate) c('floatRate', `Floating ${fmtNum(r.floatRate[0])}–${fmtPct(r.floatRate[1])}`);
    if (r.fixMonthsMax) c('fixMonths', `Fixed ≤ ${r.fixMonthsMax / 12} thn`);
    if (r.ltvMax) c('ltv', `LTV ≤ ${r.ltvMax}%`);
    if (r.graceMax != null) c('grace', r.graceMax === 0 ? 'Tanpa grace' : `Grace ≤ ${r.graceMax} bln`);
    if (r.ratioLimit) c('ratio', T.basis === 'dsr' ? `DSR ≤ ${r.ratioLimit}%` : `DSCR ≥ ${fmtX(r.ratioLimit)}`);
    if (r.schemes) c('scheme', `Skema: ${r.schemes.map(s => SCHEMES[s].name).join(' / ')}`);
    if (r.provisiMax != null) c('provisi', r.provisiMax === 0 ? 'Tanpa provisi & admin' : `Provisi ≤ ${fmtPct(r.provisiMax)}`);

    $('type-info').innerHTML = `
      <div class="type-info-head">
        <div><strong>${T.full}</strong><br>${T.desc}</div>
        ${T.d ? '<button type="button" class="btn-ghost" id="btn-reset">Reset ke nilai tipikal</button>' : ''}
      </div>
      ${norms.length ? `<div class="norms">${norms.join('')}</div>` : ''}
      ${T.notes ? `<div style="font-size:12px;color:#4b5563">${T.notes}${reg.size ? ' <span style="color:#991b1b">Merah = ketentuan program/regulasi.</span>' : ''}</div>` : ''}`;
    const b = $('btn-reset');
    if (b) b.addEventListener('click', () => { applyPreset(T); update('preset'); });
  }

  function applyPreset(T) {
    if (!T.d) return;
    const d = T.d;
    for (const k of ['principal', 'collateral', 'tenor', 'fixRate', 'fixMonths', 'floatRate', 'grace', 'extra', 'provisi', 'admin', 'income']) setField(k, d[k]);
    $('grace-type').value = d.graceType;
    $('sch-' + d.scheme).checked = true;
    $('basis-' + T.basis).checked = true;
    configureRatio();
    setField('ratio', d.ratio);
  }

  function configureRatio() {
    const dsr = radio('basis') === 'dsr';
    const sl = $('sl-ratio');
    if (dsr) { sl.min = 10; sl.max = 80; sl.step = 1; }
    else { sl.min = 0.5; sl.max = 3; sl.step = 0.05; }
    $('lbl-ratio').textContent = dsr ? 'Batas DSR' : 'Target DSCR';
    $('sfx-ratio').textContent = dsr ? '% penghasilan' : 'x';
    $('lbl-income').textContent = dsr ? 'Penghasilan Bersih / Bulan' : 'NOI / Laba Operasi Bersih / Bulan';
  }

  // ---------------- Main update ----------------
  let chart = null;
  let lastRows = [];
  let last = null;

  function update(source = '') {
    const x = readAll();
    const T = TYPE[x.type];
    const sch = SCHEMES[x.scheme];

    // keep sliders in sync with typed values
    for (const k in F) if (k !== source) syncSlider(k, x[k]);
    $('sl-grace').max = Math.max(0, x.tenor - 1);
    $('sl-grace').value = Math.min(x.grace, x.tenor - 1);
    if (source !== 'fixMonths') { $('sl-fixMonths').max = Math.max(x.tenor, x.fixMonths); $('sl-fixMonths').value = x.fixMonths; }

    // Simulations
    const sims = {};
    for (const s of Object.keys(SCHEMES)) sims[s] = simulate(x, s, x.extra);
    const act = sims[x.scheme];
    const con = x.extra > 0 ? simulate(x, x.scheme, 0) : act;
    lastRows = act.rows;

    // Hints
    $('h-principal').textContent = abbr(x.principal);
    const ltv = x.collateral > 0 ? x.principal / x.collateral * 100 : null;
    $('h-collateral').textContent = ltv != null ? `${abbr(x.collateral)} · LTV ${fmtPct(ltv, 1)}` : 'Tanpa agunan';
    $('h-tenor').textContent = yrs(x.tenor);
    $('h-fixRate').textContent = x.fixRate === 0 ? '0%' : `${fmtNum(x.fixRate / 12, 4)}%/bln`;
    $('h-floatRate').textContent = x.hasFloat ? `${fmtNum(x.floatRate / 12, 4)}%/bln` : 'Tidak berlaku';
    $('h-fixMonths').textContent = x.hasFloat ? (x.fixMonths === 0 ? 'Floating penuh' : yrs(x.fixMonths)) : 'Fixed seluruh tenor';
    $('h-grace').textContent = x.graceEff > 0 ? yrs(x.graceEff) : 'Tidak ada';
    $('h-extra').textContent = x.extra > 0 ? abbr(x.extra) + '/bln' : 'Tidak ada';
    $('h-provisi').textContent = abbr(x.principal * x.provisi / 100);
    $('h-admin').textContent = abbr(x.admin);
    $('h-income').textContent = x.income > 0 ? abbr(x.income) : '—';
    $('m-ratio').textContent = x.basis === 'dsr' ? 'Angsuran ÷ penghasilan' : 'NOI ÷ angsuran';
    $('h-ratio').textContent = x.basis === 'dsr' ? 'Umum 30–40%' : 'Umum ≥ 1,25x';
    document.querySelector('[data-f="floatRate"]').classList.toggle('na', !x.hasFloat);

    const flat = x.scheme === 'flat';
    $('lbl-fixRate').textContent = x.hasFloat ? 'Suku Bunga Fixed' : 'Suku Bunga';
    $('sfx-fixRate').textContent = flat ? '% flat p.a.' : '% p.a.';
    $('sfx-floatRate').textContent = flat ? '% flat p.a.' : '% p.a.';

    // Banner
    const termStr = `${x.tenor} bln${x.graceEff > 0 ? ` (${x.graceEff} grace + ${x.tenor - x.graceEff} angsuran)` : ''}${act.payoff < x.tenor ? ` · lunas bln ${act.payoff}` : ''}`;
    const rateStr = x.hasFloat ? (x.fixMonths > 0 ? `${fmtPct(x.fixRate)} fixed ${x.fixMonths} bln → ${fmtPct(x.floatRate)} floating` : `${fmtPct(x.floatRate)} floating`) : `${fmtPct(x.fixRate)} tetap`;
    const bannerText = {
      anuitas: `<strong>Anuitas:</strong> angsuran sama besar selama suku bunga tidak berubah; porsi pokok membesar seiring bunga menurun. Angsuran dihitung ulang saat bunga beralih ke floating.`,
      efektif: `<strong>Efektif (bunga menurun / sliding):</strong> pokok tetap <strong>${fmtMoney(act.fixedPrin)}/bln</strong>, bunga dihitung dari sisa pokok sehingga angsuran turun setiap bulan.`,
      flat: `<strong>Flat:</strong> bunga dihitung dari plafon awal (${fmtMoney(act.base)}) sepanjang tenor, angsuran tetap. Lazim untuk KKB & KTA; bunga flat jauh lebih mahal dari bunga efektif dengan angka yang sama.`
    }[x.scheme];
    $('model-banner').style.borderLeftColor = sch.color;
    $('model-banner').innerHTML = `<span>${bannerText}</span><span class="mono">${rateStr} · ${termStr}</span>`;

    // KPI: installment
    if (!act.first) {
      $('lbl-pmt').textContent = 'Angsuran per Bulan';
      $('kpi-monthly').textContent = fmtMoney(0);
      $('kpi-monthly-sub').textContent = '';
    } else if (x.scheme === 'efektif') {
      $('lbl-pmt').textContent = `Angsuran Bln ${act.first.m} → Bln ${act.last.m}`;
      $('kpi-monthly').textContent = fmtMoney(act.first.pay);
      $('kpi-monthly-sub').textContent = `Turun hingga ${fmtMoney(act.last.pay)} · pokok tetap ${fmtMoney(act.fixedPrin)}/bln`;
    } else {
      $('lbl-pmt').textContent = `Angsuran ${sch.name}${x.extra > 0 ? ' (+ tambahan)' : ''}`;
      $('kpi-monthly').textContent = fmtMoney(act.first.pay);
      const fl = act.firstFloat ? act.rows[act.firstFloat - 1] : null;
      let sub = fl ? `Mulai bln ${fl.m} (floating): ${fmtMoney(fl.pay)}/bln` : `Tetap selama ${x.tenor - x.graceEff} bln angsuran`;
      if (x.graceEff > 0) sub = `Grace: ${fmtMoney(act.rows[0].pay)}/bln · ` + sub;
      $('kpi-monthly-sub').textContent = sub;
    }

    // KPI: interest
    $('kpi-interest').textContent = fmtMoney(act.totalInt);
    const savedExtra = con.totalInt - act.totalInt;
    $('kpi-interest-sub').textContent = savedExtra > 1
      ? `Hemat ${fmtMoney(savedExtra)} dari pelunasan sebagian`
      : `${x.principal > 0 ? fmtPct(act.totalInt / x.principal * 100, 1) : '0%'} dari plafon`;

    // KPI: total
    $('kpi-total').textContent = fmtMoney(act.totalPay + act.fees);
    $('kpi-total-sub').textContent = `Pokok + bunga + provisi/admin ${fmtMoney(act.fees)}${x.graceEff > 0 && x.graceType === 'cap' ? ' · termasuk bunga kapitalisasi' : ''}`;

    // KPI: IRR
    $('kpi-irr').textContent = act.irr == null ? '—' : fmtPct(act.irr) + ' p.a.';
    const nominal = x.hasFloat && x.fixMonths > 0 ? `campuran ${fmtNum(x.fixRate)}% / ${fmtNum(x.floatRate)}%` : `bunga ${fmtPct(x.hasFloat ? x.floatRate : x.fixRate)}${flat ? ' flat' : ''}`;
    $('kpi-irr-sub').textContent = `Setara bunga efektif termasuk biaya (vs ${nominal})`;

    // Savings panel
    const A = sims.anuitas, E = sims.efektif;
    const save = A.totalInt - E.totalInt;
    $('save-big').textContent = fmtMoney(save);
    $('save-sub').textContent = A.totalInt > 0
      ? `${fmtPct(save / A.totalInt * 100, 1)} lebih sedikit bunga dibanding Anuitas${x.scheme === 'efektif' ? ' — skema aktif Anda.' : ' jika memilih skema Efektif.'}`
      : 'Tidak ada bunga yang dibayar.';
    $('save-ann').textContent = fmtMoney(A.totalInt);
    $('save-ann-sub').textContent = A.first ? `Angsuran awal ${fmtMoney(A.first.pay)}` : '';
    $('save-eff').textContent = fmtMoney(E.totalInt);
    $('save-eff-sub').textContent = E.first ? `Angsuran awal ${fmtMoney(E.first.pay)}, akhir ${fmtMoney(E.last.pay)}` : '';
    const diffFirst = E.first && A.first ? E.first.pay - A.first.pay : 0;
    $('save-first').textContent = (diffFirst >= 0 ? '+' : '−') + fmtMoney(Math.abs(diffFirst));
    let cross = null;
    for (let i = 0; i < E.rows.length; i++) {
      const e = E.rows[i], a = A.rows[i];
      if (!e.grace && a && e.pay < a.pay) { cross = e.m; break; }
    }
    $('save-first-sub').textContent = cross ? `Efektif lebih ringan mulai bln ${cross} (${yrs(cross)})` : 'Efektif tidak lebih ringan dalam tenor ini';
    const peakDiffDsr = x.income > 0 && x.basis === 'dsr' ? ` Pada penghasilan ${abbr(x.income)}, angsuran tertinggi Efektif = DSR ${fmtPct(E.peak / x.income * 100, 1)} vs Anuitas ${fmtPct(A.peak / x.income * 100, 1)}.` : '';
    $('save-note').textContent = `Penghematan muncul karena pokok dilunasi lebih cepat di awal, sehingga bunga dihitung dari saldo yang lebih kecil. Konsekuensinya angsuran awal lebih berat dan kebutuhan penghasilan minimum lebih tinggi. Jika didiskonto pada suku bunga kredit, nilai kini kedua skema setara — keuntungan nyata bergantung pada imbal hasil alternatif dana Anda.${peakDiffDsr}`;

    // Eligibility (contractual)
    const peak = con.peak;
    const dsr = x.basis === 'dsr';
    const reqMo = dsr ? (x.ratio > 0 ? peak / (x.ratio / 100) : 0) : peak * Math.max(0.01, x.ratio);
    $('elig-title').textContent = dsr ? 'Kelayakan Kredit — DSR (Debt Service Ratio)' : 'Kelayakan Kredit — DSCR (Debt Service Coverage Ratio)';
    $('elig-basis').textContent = dsr ? `Batas DSR: ${fmtPct(x.ratio, 1)}` : `Target DSCR: ${fmtX(x.ratio)}`;
    const r = T.r || {};
    $('e-ltv').textContent = ltv != null ? fmtPct(ltv, 1) : '—';
    $('e-ltv-sub').textContent = ltv != null
      ? `${r.ltvMax ? `Batas umum ≤ ${r.ltvMax}% · ` : ''}DP / self-financing ${fmtPct(Math.max(0, 100 - ltv), 1)}`
      : 'Tanpa agunan';
    $('e-ltv-box').className = 'dscr-item' + (ltv != null && (ltv > 100 || (r.ltvMax && ltv > r.ltvMax)) ? ' bad' : (ltv != null ? ' good' : ''));
    $('e-peak').textContent = fmtMoney(peak);
    $('e-peak-sub').textContent = con.peakRow ? `Bulan ${con.peakRow.m} (${con.peakRow.phase})${x.scheme === 'efektif' && con.amort.length ? ` · rata-rata ${fmtMoney(con.amort.reduce((a, q) => a + q.pay, 0) / con.amort.length)}` : ''}` : '';
    $('e-req-lbl').textContent = dsr ? 'Penghasilan Minimum' : 'NOI Minimum';
    $('e-req').textContent = fmtMoney(reqMo) + '/bln';
    $('e-req-sub').textContent = dsr
      ? `Angsuran tertinggi ÷ ${fmtPct(x.ratio, 1)} · setahun ${fmtMoney(reqMo * 12)}`
      : `${fmtX(x.ratio)} × angsuran · 12 bln puncak (bln ${con.peak12Start}–${con.peak12Start + con.win - 1}): ${fmtMoney(con.peak12 * Math.max(0.01, x.ratio))}`;
    $('e-act-lbl').textContent = dsr ? 'DSR Aktual' : 'DSCR Aktual';
    const actBox = $('e-act-box');
    if (x.income > 0 && peak > 0) {
      const v = dsr ? peak / x.income * 100 : x.income / peak;
      const ok = dsr ? v <= x.ratio : v >= x.ratio;
      $('e-act').textContent = dsr ? fmtPct(v, 1) : fmtX(v);
      $('e-act-sub').textContent = ok
        ? (dsr ? `Lolos · sisa penghasilan ${fmtMoney(x.income - peak)}/bln` : `Lolos · bantalan kas ${fmtMoney(x.income - peak)}/bln`)
        : (dsr ? `Melebihi batas · kurang ${fmtMoney(reqMo - x.income)}/bln penghasilan` : `Di bawah target · kurang ${fmtMoney(reqMo - x.income)}/bln NOI`);
      actBox.className = 'dscr-item ' + (ok ? 'good' : 'bad');
    } else {
      $('e-act').textContent = '—';
      $('e-act-sub').textContent = `Isi ${dsr ? 'penghasilan' : 'NOI'} untuk menguji`;
      actBox.className = 'dscr-item';
    }

    // Warnings
    const W = check(T, x, con);
    document.querySelectorAll('.control-row').forEach(row => {
      const f = row.dataset.f;
      const hits = W.filter(w => w.fields.includes(f) && w.sev !== 'info');
      const sev = hits.some(w => w.sev === 'reg') ? 'reg' : (hits.length ? 'typ' : '');
      row.classList.toggle('dev-reg', sev === 'reg');
      row.classList.toggle('dev-typ', sev === 'typ');
      row.querySelector('.flag').textContent = sev === 'reg' ? 'Melanggar ketentuan' : (sev === 'typ' ? 'Di luar kebiasaan' : '');
    });
    const nReg = W.filter(w => w.sev === 'reg').length, nTyp = W.filter(w => w.sev === 'typ').length;
    const box = $('warn-box');
    box.className = 'warn-box ' + (nReg ? 'has-reg' : (nTyp ? 'has-typ' : 'ok'));
    const order = { reg: 0, typ: 1, info: 2 };
    const label = { reg: 'Kritis', typ: 'Tidak lazim', info: 'Info' };
    const headTxt = nReg || nTyp
      ? `⚠ ${nReg + nTyp} parameter menyimpang dari ${T.id === 'custom' ? 'batas umum perbankan' : `kebiasaan persetujuan ${T.name}`} — simulasi tetap dihitung`
      : `✓ Semua parameter dalam kisaran umum persetujuan ${T.id === 'custom' ? 'bank' : T.name}`;
    box.innerHTML = `
      <div class="warn-head"><span>${headTxt}</span>
        <span class="warn-legend"><span><i style="background:#ef4444"></i>Kritis / ketentuan program</span><span><i style="background:#f59e0b"></i>Di luar praktik umum</span><span><i style="background:#3b82f6"></i>Info</span></span></div>
      ${W.length ? `<ul class="warn-list">${W.sort((a, b) => order[a.sev] - order[b.sev]).map(w => `<li><span class="sev ${w.sev}">${label[w.sev]}</span><span>${w.msg}</span></li>`).join('')}</ul>` : ''}`;

    last = { x, T, sims, act, con, W };
    saveDraft();
    window.dispatchEvent(new Event('kredit:change'));
    renderCompare(sims, x);
    renderTable(act);
    renderChart(x, act, sims);
  }

  // ---------------- Comparison table ----------------
  function renderCompare(sims, x) {
    const keys = Object.keys(SCHEMES);
    const A = sims.anuitas;
    $('cmp-head').innerHTML = `<tr><th>Metrik</th>${keys.map(k => `<th class="${k === x.scheme ? 'active' : ''}"><span class="dot" style="background:${SCHEMES[k].color}"></span>${SCHEMES[k].name}${k === x.scheme ? ' (aktif)' : ''}</th>`).join('')}</tr>`;
    const row = (label, fn, cls = '') => `<tr class="${cls}"><td>${label}</td>${keys.map(k => `<td class="${k === x.scheme ? 'active' : ''}">${fn(sims[k], k)}</td>`).join('')}</tr>`;
    $('cmp-body').innerHTML = [
      row('Angsuran pertama (setelah grace)', s => s.first ? fmtMoney(s.first.pay) : '—'),
      row('Angsuran terakhir', s => s.last ? fmtMoney(s.last.pay) : '—'),
      row('Angsuran tertinggi', s => fmtMoney(s.peak)),
      row('Total bunga', s => fmtMoney(s.totalInt), 'hl'),
      row('Selisih bunga vs Anuitas', s => {
        const d = s.totalInt - A.totalInt;
        if (Math.abs(d) < 1) return '—';
        return `<span style="color:${d < 0 ? 'var(--principal)' : 'var(--interest)'}">${d < 0 ? 'Hemat ' : '+'}${fmtMoney(Math.abs(d))}</span>`;
      }, 'hl'),
      row('Total pembayaran + biaya', s => fmtMoney(s.totalPay + s.fees)),
      row('Biaya kredit efektif (IRR)', s => s.irr == null ? '—' : fmtPct(s.irr) + ' p.a.'),
      row('Lunas pada bulan', s => String(s.payoff))
    ].join('');
  }

  // ---------------- Schedule table ----------------
  function renderTable(act) {
    const thead = $('schedule-head'), tbody = $('schedule-body');
    const rateCell = (a, b) => a === b ? fmtPct(a) : `${fmtNum(a)}–${fmtPct(b)}`;
    if (radio('tview') === 'yearly') {
      $('table-title').textContent = 'Ringkasan Tahunan';
      thead.innerHTML = `<tr><th>Tahun</th><th>Bunga</th><th>Total Angsuran</th><th>Pokok</th><th>Bunga Dibayar</th><th>Sisa Pokok</th><th>Akum. Bunga</th></tr>`;
      tbody.innerHTML = act.yearly.map(y => {
        const label = y.months < 12 ? `Thn ${y.year} (${y.months} bln)` : `Tahun ${y.year}`;
        const badge = y.grace === y.months ? ' <span class="badge badge-grace">Grace</span>' : (y.grace > 0 ? ` <span class="badge badge-grace">${y.grace} bln G</span>` : '');
        return `<tr${y.grace === y.months ? ' class="grace-row"' : ''}>
          <td>${label}${badge}</td>
          <td>${rateCell(y.rmin, y.rmax)}</td>
          <td>${fmtMoney(y.pay)}</td>
          <td style="color: var(--principal);">${fmtMoney(y.prin)}</td>
          <td style="color: var(--interest);">${fmtMoney(y.int)}</td>
          <td><strong>${fmtMoney(y.bal)}</strong></td>
          <td>${fmtMoney(y.cum)}</td></tr>`;
      }).join('');
    } else {
      $('table-title').textContent = `Jadwal Angsuran Bulanan (${act.rows.length} bulan)`;
      thead.innerHTML = `<tr><th>Bln</th><th class="center">Fase</th><th>Bunga</th><th>Angsuran</th><th>Pokok</th><th>Bunga Dibayar</th><th>Sisa Pokok</th><th>Akum. Bunga</th></tr>`;
      tbody.innerHTML = act.rows.map(r => {
        const cls = r.grace ? 'grace-row' : (r.m === act.firstFloat ? 'float-start' : '');
        const b = r.grace ? 'badge-grace' : (r.phase === 'Floating' ? 'badge-float' : 'badge-fixed');
        return `<tr class="${cls}">
          <td>${r.m}</td>
          <td class="center"><span class="badge ${b}">${r.phase}</span></td>
          <td>${fmtPct(r.rate)}</td>
          <td>${fmtMoney(r.pay)}</td>
          <td style="color: var(--principal);">${fmtMoney(r.prin)}</td>
          <td style="color: var(--interest);">${fmtMoney(r.int)}</td>
          <td><strong>${fmtMoney(r.bal)}</strong></td>
          <td>${fmtMoney(r.cum)}</td></tr>`;
      }).join('');
    }
  }

  // ---------------- Chart ----------------
  const axisMoney = (v) => {
    const a = Math.abs(v), idr = isIDR(), p = curPrefix();
    const u = idr ? [[1e12, 'T'], [1e9, 'M'], [1e6, 'jt'], [1e3, 'rb']] : [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
    for (const [d, s] of u) if (a >= d) return p + fmtNum(v / d, 1) + ' ' + s;
    return p + fmtNum(v, 0);
  };

  function renderChart(x, act, sims) {
    if (typeof Chart === 'undefined') return;
    const ctx = $('loanChart').getContext('2d');
    if (chart) chart.destroy();
    const compare = $('compare-toggle').checked;
    const others = compare ? Object.keys(SCHEMES).filter(k => k !== x.scheme) : [];
    const maxLen = Math.max(act.rows.length, ...others.map(k => sims[k].rows.length));
    const self = SCHEMES[x.scheme];
    const floatMonth = act.firstFloat;
    const common = {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: { position: 'top', labels: { usePointStyle: true, boxWidth: 8 } } }
    };
    const line = (label, data, color, extra = {}) => ({ type: 'line', label, data, borderColor: color, backgroundColor: 'transparent', borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, fill: false, tension: 0.1, ...extra });

    if (radio('cview') === 'balance') {
      $('chart-title').textContent = 'Trajektori Sisa Pokok & Akumulasi Bunga';
      const labels = [];
      const series = (s, f, start) => { const out = [start]; for (let m = 1; m <= maxLen; m++) { const r = s.rows[m - 1]; out.push(r ? f(r) : f(null, s)); } return out; };
      for (let m = 0; m <= maxLen; m++) labels.push('B' + m);
      const datasets = [
        line(`Sisa Pokok (${self.name})`, series(act, r => r ? r.bal : 0, x.principal), self.color, { borderWidth: 2.5, fill: true, backgroundColor: self.fill }),
        line(`Akumulasi Bunga (${self.name})`, series(act, (r, s) => r ? r.cum : s.totalInt, 0), '#dc2626', { borderDash: [4, 4] })
      ];
      for (const k of others) {
        const s = sims[k], c = SCHEMES[k];
        datasets.push(line(`Sisa Pokok (${c.name})`, series(s, r => r ? r.bal : 0, x.principal), c.color, { borderDash: [6, 4] }));
        datasets.push(line(`Akum. Bunga (${c.name})`, series(s, (r, ss) => r ? r.cum : ss.totalInt, 0), c.color, { borderDash: [2, 3], borderWidth: 1.5 }));
      }
      chart = new Chart(ctx, {
        type: 'line',
        data: { labels, datasets },
        options: {
          ...common,
          plugins: {
            ...common.plugins,
            tooltip: {
              callbacks: {
                title: (items) => {
                  const m = parseInt(items[0].label.slice(1), 10);
                  const r = act.rows[m - 1];
                  return m === 0 ? 'Pencairan (bulan 0)' : `Bulan ${m} (${yrs(m)})${r ? ' — ' + r.phase + ' ' + fmtPct(r.rate) : ''}`;
                },
                label: (c) => `${c.dataset.label}: ${fmtMoney(c.parsed.y)}`
              }
            }
          },
          scales: {
            x: { ticks: { autoSkip: true, maxTicksLimit: 13 }, grid: { color: (c) => (floatMonth && c.index === floatMonth - 1 ? '#f59e0b' : 'rgba(0,0,0,0.05)') } },
            y: { beginAtZero: true, ticks: { callback: v => axisMoney(v) } }
          }
        }
      });
    } else {
      $('chart-title').textContent = `Angsuran Bulanan — Pokok vs Bunga (${self.name})`;
      const labels = [], prin = [], int = [], tot = [];
      const otherTot = Object.fromEntries(others.map(k => [k, []]));
      for (let m = 1; m <= maxLen; m++) {
        labels.push('B' + m);
        const r = act.rows[m - 1];
        prin.push(r ? r.prin : 0); int.push(r ? r.int : 0); tot.push(r ? r.pay : 0);
        for (const k of others) { const q = sims[k].rows[m - 1]; otherTot[k].push(q ? q.pay : null); }
      }
      const datasets = [
        { type: 'bar', label: 'Pokok', data: prin, backgroundColor: 'rgba(5,150,105,0.78)', stack: 'p', barPercentage: 1, categoryPercentage: 0.92, order: 2 },
        { type: 'bar', label: 'Bunga', data: int, backgroundColor: 'rgba(220,38,38,0.68)', stack: 'p', barPercentage: 1, categoryPercentage: 0.92, order: 2 },
        line(`Total Angsuran (${self.name})`, tot, '#1e3a8a', { order: 0, stack: 'l1' })
      ];
      others.forEach((k, i) => datasets.push(line(`Total Angsuran (${SCHEMES[k].name})`, otherTot[k], SCHEMES[k].color, { borderDash: [5, 4], borderWidth: 2.5, order: 0, stack: 'l' + (i + 2) })));
      const dsr = x.basis === 'dsr';
      chart = new Chart(ctx, {
        type: 'bar',
        data: { labels, datasets },
        options: {
          ...common,
          plugins: {
            ...common.plugins,
            tooltip: {
              callbacks: {
                title: (items) => {
                  const m = parseInt(items[0].label.slice(1), 10);
                  const r = act.rows[m - 1];
                  return `Bulan ${m}${r ? ` — ${r.phase} ${fmtPct(r.rate)}` : ''}`;
                },
                label: (c) => c.parsed.y == null ? null : `${c.dataset.label}: ${fmtMoney(c.parsed.y)}`,
                afterBody: (items) => {
                  const m = parseInt(items[0].label.slice(1), 10);
                  const r = act.rows[m - 1];
                  if (!r || !(x.ratio > 0)) return '';
                  return dsr
                    ? `Penghasilan min. (DSR ${fmtPct(x.ratio, 1)}): ${fmtMoney(r.sched / (x.ratio / 100))}`
                    : `NOI min. (DSCR ${fmtX(x.ratio)}): ${fmtMoney(r.sched * x.ratio)}`;
                }
              }
            }
          },
          scales: {
            x: { stacked: true, ticks: { autoSkip: true, maxTicksLimit: 13 } },
            y: { stacked: true, beginAtZero: true, ticks: { callback: v => axisMoney(v) } }
          }
        }
      });
    }
  }

  // ---------------- CSV ----------------
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.h);
    toast.h = setTimeout(() => t.classList.remove('show'), 2600);
  }
  // ---------------- Penyimpanan file & ekspor ----------------
  const LIBS = {
    xlsx: ['/vendor/xlsx.full.min.js'],
    pdf: [
      '/vendor/jspdf.umd.min.js',
      '/vendor/jspdf.plugin.autotable.min.js'
    ]
  };
  const loaded = {};
  const loadScript = (src) => loaded[src] || (loaded[src] = new Promise((res, rej) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = res;
    el.onerror = () => { delete loaded[src]; el.remove(); rej(new Error('Pustaka ekspor gagal dimuat — periksa koneksi internet.')); };
    document.head.appendChild(el);
  }));
  const loadLibs = async (k) => { for (const src of LIBS[k]) await loadScript(src); };
  $('btn-xlsx').addEventListener('pointerenter', () => loadLibs('xlsx').catch(() => {}), { once: true });
  $('btn-pdf').addEventListener('pointerenter', () => loadLibs('pdf').catch(() => {}), { once: true });

  async function saveFile(filename, data) {
    const blob = data instanceof Blob ? data : new Blob([data]);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const saveErr = (e) => (e && e.message) || 'Ekspor gagal.';
  const fileBase = () => `simulasi-kredit_${last.x.type}_${last.x.scheme}_${cur().code}`;
  async function runExport(btn, fn) {
    if (!last) return;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Menyiapkan…';
    try {
      const msg = await fn();
      if (msg) toast(msg);
    } catch (e) {
      toast(saveErr(e));
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  }

  const SEV_LABEL = { reg: 'Kritis', typ: 'Tidak lazim', info: 'Info' };
  const FIELD_LABEL = {
    principal: 'Plafon', collateral: 'Agunan / LTV', tenor: 'Tenor', fixRate: 'Suku bunga', fixMonths: 'Masa fixed',
    floatRate: 'Suku bunga floating', grace: 'Masa tenggang', extra: 'Pelunasan sebagian', provisi: 'Provisi',
    admin: 'Administrasi', ratio: 'Rasio kelayakan', income: 'Penghasilan / NOI', scheme: 'Skema bunga'
  };
  const fmtKind = (v, k) => v == null ? '—' : k === 'money' ? fmtMoney(v) : k === 'pct' ? fmtPct(v) : k === 'x' ? fmtX(v) : String(v);

  function reportData() {
    const { x, T, sims, act, con } = last;
    const A = sims.anuitas, E = sims.efektif;
    const ltv = x.collateral > 0 ? x.principal / x.collateral * 100 : null;
    const dsr = x.basis === 'dsr';
    const peak = con.peak;
    const req = dsr ? (x.ratio > 0 ? peak / (x.ratio / 100) : 0) : peak * Math.max(0.01, x.ratio);
    const actual = x.income > 0 && peak > 0 ? (dsr ? peak / x.income * 100 : x.income / peak) : null;
    const params = [
      ['Jenis kredit', T.full, 'text'],
      ['Skema bunga', SCHEMES[x.scheme].name, 'text'],
      ['Mata uang', `${cur().code} - ${cur().name}`, 'text'],
      ['Plafon kredit', x.principal, 'money'],
      ['Nilai agunan / harga aset', x.collateral, 'money'],
      ['LTV', ltv, 'pct'],
      ['Tenor (bulan)', x.tenor, 'int'],
      [x.hasFloat ? 'Suku bunga fixed (p.a.)' : 'Suku bunga (p.a.)', x.fixRate, 'pct'],
      ['Masa bunga fixed (bulan)', Math.min(x.fixMonths, x.tenor), 'int'],
      ['Suku bunga floating (p.a.)', x.hasFloat ? x.floatRate : null, 'pct'],
      ['Masa tenggang (bulan)', x.graceEff, 'int'],
      ['Jenis masa tenggang', x.graceType === 'io' ? 'Bayar bunga saja' : 'Kapitalisasi', 'text'],
      ['Pelunasan sebagian / bulan', x.extra, 'money'],
      ['Biaya provisi (% plafon)', x.provisi, 'pct'],
      ['Biaya administrasi', x.admin, 'money'],
      [dsr ? 'Batas DSR' : 'Target DSCR', x.ratio, dsr ? 'pct' : 'x'],
      [dsr ? 'Penghasilan bersih / bulan' : 'NOI / bulan', x.income, 'money']
    ];
    const results = [
      ['Angsuran pertama (setelah grace)', act.first ? act.first.pay : 0, 'money'],
      ['Angsuran tertinggi (kontraktual)', peak, 'money'],
      ['Angsuran terakhir', act.last ? act.last.pay : 0, 'money'],
      ['Total bunga', act.totalInt, 'money'],
      ['Biaya provisi + administrasi', act.fees, 'money'],
      ['Total pembayaran + biaya', act.totalPay + act.fees, 'money'],
      ['Biaya kredit efektif (IRR, p.a.)', act.irr, 'pct'],
      ['Lunas pada bulan ke-', act.payoff, 'int'],
      [dsr ? 'Penghasilan minimum / bulan' : 'NOI minimum / bulan', req, 'money'],
      [dsr ? 'DSR aktual' : 'DSCR aktual', actual, dsr ? 'pct' : 'x'],
      ['Total bunga skema Anuitas', A.totalInt, 'money'],
      ['Total bunga skema Efektif', E.totalInt, 'money'],
      ['Hemat bunga Efektif vs Anuitas', A.totalInt - E.totalInt, 'money'],
      ['Hemat bunga Efektif vs Anuitas (%)', A.totalInt > 0 ? (A.totalInt - E.totalInt) / A.totalInt * 100 : 0, 'pct'],
      ['Selisih angsuran awal Efektif - Anuitas', E.first && A.first ? E.first.pay - A.first.pay : 0, 'money']
    ];
    const keys = Object.keys(SCHEMES);
    const cmp = [
      ['Angsuran pertama', s => (s.first ? s.first.pay : 0), 'money'],
      ['Angsuran terakhir', s => (s.last ? s.last.pay : 0), 'money'],
      ['Angsuran tertinggi', s => s.peak, 'money'],
      ['Total bunga', s => s.totalInt, 'money'],
      ['Selisih bunga vs Anuitas', s => s.totalInt - A.totalInt, 'money'],
      ['Total pembayaran + biaya', s => s.totalPay + s.fees, 'money'],
      ['Biaya kredit efektif (IRR, p.a.)', s => s.irr, 'pct'],
      ['Lunas pada bulan', s => s.payoff, 'int']
    ].map(([l, f, k]) => [l, keys.map(q => f(sims[q])), k]);
    return { x, T, sims, act, con, params, results, cmp, keys };
  }

  // ---- Spreadsheet (.xlsx) ----
  async function buildXlsx() {
    await loadLibs('xlsx');
    const XL = window.XLSX;
    const R = reportData();
    const wb = XL.utils.book_new();
    const NF = { money: '#,##0', pct: '0.00%', x: '0.00"x"', int: '0' };
    const val = (v, k) => (v == null ? '' : k === 'pct' ? v / 100 : v);
    const sheet = (aoa, kindAt, widths) => {
      const ws = XL.utils.aoa_to_sheet(aoa);
      const range = XL.utils.decode_range(ws['!ref']);
      for (let r = range.s.r; r <= range.e.r; r++) {
        for (let c = range.s.c; c <= range.e.c; c++) {
          const cell = ws[XL.utils.encode_cell({ r, c })];
          const k = cell && cell.t === 'n' ? kindAt(r, c) : null;
          if (k && NF[k]) cell.z = NF[k];
        }
      }
      ws['!cols'] = widths.map(w => ({ wch: w }));
      return ws;
    };

    // Ringkasan
    const aoa = [], kr = [];
    const push = (row, k) => { aoa.push(row); kr.push(k || null); };
    push([`Simulasi Kredit - ${R.T.full}`]);
    push([`Dibuat ${new Date().toLocaleString('id-ID')} - mata uang ${cur().code} (format saja, tanpa konversi kurs)`]);
    push([]);
    push(['PARAMETER', 'Nilai']);
    R.params.forEach(([l, v, k]) => push([l, val(v, k)], k));
    push([]);
    push(['HASIL', 'Nilai']);
    R.results.forEach(([l, v, k]) => push([l, val(v, k)], k));
    XL.utils.book_append_sheet(wb, sheet(aoa, r => kr[r], [44, 30]), 'Ringkasan');

    // Peringatan
    const W = last.W;
    const wAoa = [['Tingkat', 'Parameter', 'Catatan']].concat(
      W.length ? W.map(w => [SEV_LABEL[w.sev], w.fields.map(f => FIELD_LABEL[f] || f).join(', '), w.msg]) : [['OK', '-', 'Semua parameter dalam kisaran umum persetujuan.']]);
    XL.utils.book_append_sheet(wb, sheet(wAoa, () => null, [12, 24, 110]), 'Peringatan');

    // Perbandingan skema
    const cAoa = [['Metrik'].concat(R.keys.map(k => SCHEMES[k].name + (k === R.x.scheme ? ' (aktif)' : '')))]
      .concat(R.cmp.map(([l, vals, k]) => [l].concat(vals.map(v => val(v, k)))));
    const cKinds = [null].concat(R.cmp.map(c => c[2]));
    XL.utils.book_append_sheet(wb, sheet(cAoa, r => cKinds[r], [34, 22, 22, 22]), 'Perbandingan Skema');

    // Jadwal tiap skema (skema aktif lebih dulu)
    const order = [R.x.scheme].concat(R.keys.filter(k => k !== R.x.scheme));
    const schedHead = ['Bulan', 'Fase', 'Suku bunga', 'Angsuran terjadwal', 'Pelunasan sebagian', 'Total angsuran', 'Pokok', 'Bunga', 'Sisa pokok', 'Akumulasi bunga'];
    const schedKind = (r, c) => (r === 0 ? null : c === 0 ? 'int' : c === 2 ? 'pct' : c >= 3 ? 'money' : null);
    for (const k of order) {
      const rows = R.sims[k].rows.map(q => [q.m, q.phase, q.rate / 100, q.sched, q.extra, q.pay, q.prin, q.int, q.bal, q.cum]);
      const name = `Jadwal ${SCHEMES[k].name}${k === R.x.scheme ? ' (aktif)' : ''}`;
      XL.utils.book_append_sheet(wb, sheet([schedHead].concat(rows), schedKind, [7, 16, 11, 18, 18, 18, 18, 18, 20, 20]), name);
    }

    // Ringkasan tahunan skema aktif
    const yHead = ['Tahun', 'Bulan', 'Suku bunga min', 'Suku bunga maks', 'Total angsuran', 'Pokok', 'Bunga', 'Sisa pokok', 'Akumulasi bunga'];
    const yRows = R.act.yearly.map(y => [y.year, y.months, y.rmin / 100, y.rmax / 100, y.pay, y.prin, y.int, y.bal, y.cum]);
    const yKind = (r, c) => (r === 0 ? null : c <= 1 ? 'int' : c <= 3 ? 'pct' : 'money');
    XL.utils.book_append_sheet(wb, sheet([yHead].concat(yRows), yKind, [7, 7, 14, 14, 20, 20, 20, 20, 20]), 'Ringkasan Tahunan');

    const buf = XL.write(wb, { bookType: 'xlsx', type: 'array' });
    return { filename: fileBase() + '.xlsx', blob: new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }) };
  }
  $('btn-xlsx').addEventListener('click', () => runExport($('btn-xlsx'), async () => {
    const f = await buildXlsx();
    saveFile(f.filename, f.blob);
    return 'Spreadsheet (.xlsx) disimpan.';
  }));

  // ---- PDF ----
  const PDF_MAP = { '≤': '<=', '≥': '>=', '→': '->', '÷': '/', '×': 'x', '−': '-', '✓': '', '⚠': '!', '\u202f': ' ', '\u00a0': ' ', '’': "'" };
  const pdfSafe = (s) => String(s == null ? '' : s)
    .replace(/[≤≥→÷×−✓⚠\u202f\u00a0’]/g, c => PDF_MAP[c])
    .replace(/[^\x00-\xff€–—…•‘“”]/g, '?');

  async function buildPdf() {
    await loadLibs('pdf');
    const { jsPDF } = window.jspdf;
    let blob;
    codeMode = true;
    try {
      const R = reportData();
      const W = check(R.T, R.x, R.con).sort((a, b) => ({ reg: 0, typ: 1, info: 2 }[a.sev] - { reg: 0, typ: 1, info: 2 }[b.sev]));
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const PW = doc.internal.pageSize.getWidth(), PH = doc.internal.pageSize.getHeight(), M = 40;
      const blue = [37, 99, 235];
      const tbl = (opts) => {
        doc.autoTable(Object.assign({
          theme: 'grid',
          margin: { left: M, right: M, top: M, bottom: 40 },
          styles: { fontSize: 8.5, cellPadding: 3.5, lineColor: [229, 231, 235], lineWidth: 0.5 },
          headStyles: { fillColor: blue, textColor: 255, fontStyle: 'bold' }
        }, opts));
        return doc.lastAutoTable.finalY;
      };
      const heading = (text, y) => {
        if (y > PH - 90) { doc.addPage(); y = M; }
        doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.setTextColor(17, 24, 39);
        doc.text(pdfSafe(text), M, y);
        return y + 8;
      };

      // Judul
      doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.setTextColor(17, 24, 39);
      doc.text(pdfSafe('Simulasi Kredit - ' + R.T.full), M, M + 6);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(107, 114, 128);
      doc.text(pdfSafe(`Skema ${SCHEMES[R.x.scheme].name} · mata uang ${cur().code} · dibuat ${new Date().toLocaleString('id-ID')}`), M, M + 22);
      let y = M + 34;

      // Parameter & hasil berdampingan
      const half = (PW - 2 * M - 12) / 2;
      const row = ([l, v, k]) => [pdfSafe(l), pdfSafe(k === 'text' ? v : fmtKind(v, k))];
      const yA = tbl({ startY: y, head: [['Parameter', 'Nilai']], body: R.params.map(row), tableWidth: half, margin: { left: M, right: M + half + 12 }, columnStyles: { 1: { halign: 'right' } } });
      const yB = tbl({ startY: y, head: [['Hasil', 'Nilai']], body: R.results.map(row), tableWidth: half, margin: { left: M + half + 12, right: M },
        columnStyles: { 1: { halign: 'right' } },
        didParseCell: (d) => { if (d.section === 'body' && /^Hemat bunga/.test(R.results[d.row.index][0])) { d.cell.styles.fillColor = [236, 253, 245]; d.cell.styles.fontStyle = 'bold'; d.cell.styles.textColor = [4, 120, 87]; } } });
      y = Math.max(yA, yB) + 20;

      // Peringatan
      y = heading(W.some(w => w.sev !== 'info') ? 'Peringatan: parameter di luar kebiasaan persetujuan' : 'Pemeriksaan parameter', y);
      const sevFill = { reg: [254, 226, 226], typ: [254, 243, 199], info: [219, 234, 254] };
      const sevText = { reg: [153, 27, 27], typ: [146, 64, 14], info: [30, 64, 175] };
      y = tbl({
        startY: y,
        head: [['Tingkat', 'Catatan']],
        body: W.length ? W.map(w => [SEV_LABEL[w.sev], pdfSafe(w.msg)]) : [['OK', `Semua parameter dalam kisaran umum persetujuan ${R.T.id === 'custom' ? 'bank' : R.T.name}.`]],
        columnStyles: { 0: { cellWidth: 70, fontStyle: 'bold' } },
        didParseCell: (d) => {
          if (d.section !== 'body' || d.column.index !== 0 || !W.length) return;
          const sv = W[d.row.index].sev;
          d.cell.styles.fillColor = sevFill[sv];
          d.cell.styles.textColor = sevText[sv];
        }
      }) + 20;

      // Grafik (tampilan grafik yang sedang aktif)
      const cv = $('loanChart');
      if (cv && cv.width && cv.height) {
        const w = PW - 2 * M, h = w * cv.height / cv.width;
        if (y + h + 20 > PH - 40) { doc.addPage(); y = M; }
        y = heading($('chart-title').textContent, y);
        const tmp = document.createElement('canvas');
        tmp.width = cv.width; tmp.height = cv.height;
        const g = tmp.getContext('2d');
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, tmp.width, tmp.height);
        g.drawImage(cv, 0, 0);
        doc.addImage(tmp.toDataURL('image/jpeg', 0.92), 'JPEG', M, y + 4, w, h);
        y += h + 24;
      }

      // Perbandingan skema
      y = heading('Perbandingan skema bunga', y);
      const activeCol = R.keys.indexOf(R.x.scheme) + 1;
      y = tbl({
        startY: y,
        head: [['Metrik'].concat(R.keys.map(k => SCHEMES[k].name + (k === R.x.scheme ? ' (aktif)' : '')))],
        body: R.cmp.map(([l, vals, k]) => [pdfSafe(l)].concat(vals.map(v => pdfSafe(fmtKind(v, k))))),
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' } },
        didParseCell: (d) => { if (d.section === 'body' && d.column.index === activeCol) d.cell.styles.fillColor = [238, 242, 255]; }
      }) + 20;

      // Ringkasan tahunan
      y = heading(`Ringkasan tahunan (${SCHEMES[R.x.scheme].name})`, y);
      const right = Object.fromEntries([1, 2, 3, 4, 5, 6].map(i => [i, { halign: 'right' }]));
      y = tbl({
        startY: y,
        head: [['Tahun', 'Suku bunga', 'Total angsuran', 'Pokok', 'Bunga', 'Sisa pokok', 'Akum. bunga']],
        body: R.act.yearly.map(q => [
          q.months < 12 ? `${q.year} (${q.months} bln)` : String(q.year),
          pdfSafe(q.rmin === q.rmax ? fmtPct(q.rmin) : `${fmtNum(q.rmin)}-${fmtPct(q.rmax)}`),
          pdfSafe(fmtMoney(q.pay)), pdfSafe(fmtMoney(q.prin)), pdfSafe(fmtMoney(q.int)), pdfSafe(fmtMoney(q.bal)), pdfSafe(fmtMoney(q.cum))
        ]),
        styles: { fontSize: 7.5, cellPadding: 3, lineColor: [229, 231, 235], lineWidth: 0.5 },
        columnStyles: right
      }) + 20;

      // Jadwal bulanan
      doc.addPage();
      y = heading(`Jadwal angsuran bulanan (${SCHEMES[R.x.scheme].name}, ${R.act.rows.length} bulan)`, M);
      tbl({
        startY: y,
        head: [['Bln', 'Fase', 'Bunga', 'Angsuran', 'Pokok', 'Bunga dibayar', 'Sisa pokok', 'Akum. bunga']],
        body: R.act.rows.map(q => [String(q.m), q.phase, pdfSafe(fmtPct(q.rate)), pdfSafe(fmtMoney(q.pay)), pdfSafe(fmtMoney(q.prin)), pdfSafe(fmtMoney(q.int)), pdfSafe(fmtMoney(q.bal)), pdfSafe(fmtMoney(q.cum))]),
        styles: { fontSize: 7, cellPadding: 2.5, lineColor: [229, 231, 235], lineWidth: 0.5 },
        columnStyles: Object.fromEntries([2, 3, 4, 5, 6, 7].map(i => [i, { halign: 'right' }])),
        didParseCell: (d) => { if (d.section === 'body' && R.act.rows[d.row.index].grace) d.cell.styles.fillColor = [255, 251, 235]; }
      });

      // Catatan & nomor halaman
      const note = 'Simulasi ini bersifat ilustratif. Kisaran "tipikal" adalah gambaran umum praktik perbankan Indonesia dan ketentuan program pemerintah; kebijakan tiap bank, profil debitur, hasil SLIK OJK dan regulasi terbaru dapat berbeda. Mata uang hanya format (tanpa konversi kurs). Penalti pelunasan, asuransi, notaris dan appraisal tidak dihitung.';
      const pages = doc.getNumberOfPages();
      for (let i = 1; i <= pages; i++) {
        doc.setPage(i);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(120);
        if (i === 1) doc.text(doc.splitTextToSize(pdfSafe(note), PW - 2 * M - 60), M, PH - 26);
        doc.text(`${i} / ${pages}`, PW - M, PH - 18, { align: 'right' });
      }
      blob = doc.output('blob');
    } finally {
      codeMode = false;
    }
    return { filename: fileBase() + '.pdf', blob };
  }
  $('btn-pdf').addEventListener('click', () => runExport($('btn-pdf'), async () => {
    const f = await buildPdf();
    saveFile(f.filename, f.blob);
    return 'PDF disimpan.';
  }));
  $('btn-email').addEventListener('click', () => window.dispatchEvent(new Event('kredit:email')));

  // ---- CSV (jadwal skema aktif) ----
  $('btn-csv').addEventListener('click', () => runExport($('btn-csv'), async () => {
    const head = 'Bulan,Fase,Suku Bunga (%),Angsuran Terjadwal,Pelunasan Sebagian,Total Angsuran,Pokok,Bunga,Sisa Pokok,Akumulasi Bunga\n';
    const csv = head + lastRows.map(r => [r.m, `"${r.phase}"`, r.rate, r.sched.toFixed(2), r.extra.toFixed(2), r.pay.toFixed(2), r.prin.toFixed(2), r.int.toFixed(2), r.bal.toFixed(2), r.cum.toFixed(2)].join(',')).join('\n');
    let copied = false;
    try { await navigator.clipboard.writeText(csv); copied = true; } catch (e) { /* clipboard ditolak */ }
    try {
      await saveFile(fileBase() + '.csv', csv);
      return copied ? 'CSV disimpan dan disalin ke clipboard.' : 'CSV disimpan.';
    } catch (e) {
      if (copied) return 'CSV disalin ke clipboard. ' + saveErr(e);
      throw e;
    }
  }));

  // ---------------- Wiring ----------------
  for (const key in F) {
    const el = $('in-' + key), sl = $('sl-' + key);
    el.addEventListener('input', () => { sanitize(el, key); update(); });
    el.addEventListener('blur', () => {
      let v = readField(key);
      if (key === 'tenor') v = Math.min(MAX_TENOR, Math.max(1, v));
      if (key === 'ratio' && !(v > 0)) v = radio('basis') === 'dsr' ? 35 : 1.25;
      el.value = fmtField(key, v);
      update();
    });
    if (sl) sl.addEventListener('input', () => {
      const f = F[key];
      const v = f.log ? logToVal(sl.value, f.log) : parseFloat(sl.value);
      setField(key, v);
      update(key);
    });
  }

  document.querySelectorAll('input[name="ltype"]').forEach(el => el.addEventListener('change', (e) => {
    const T = TYPE[el.value];
    renderTypeInfo(T);
    if (e.isTrusted) applyPreset(T);
    update('preset');
  }));
  document.querySelectorAll('input[name="basis"]').forEach(el => el.addEventListener('change', (e) => {
    configureRatio();
    if (e.isTrusted) {
      const T = TYPE[radio('ltype')];
      setField('ratio', T.basis === el.value && T.d ? T.d.ratio : (el.value === 'dsr' ? 35 : 1.25));
    }
    update();
  }));
  $('currency').addEventListener('change', () => {
    const vals = {};
    for (const k in F) {
      const s = $('in-' + k).value;
      vals[k] = F[k].kind === 'dec' ? (parseFloat(s.replace(/,/g, '.')) || 0) : (parseInt(s.replace(/\D/g, ''), 10) || 0);
    }
    for (const k in F) setField(k, vals[k]);
    applyCurrencyLabels();
    renderTypeInfo(TYPE[radio('ltype')]);
    update();
  });
  function applyCurrencyLabels() {
    document.querySelectorAll('.cur-pfx').forEach(p => { p.textContent = curPrefix().trim(); });
    const strip = (v) => abbr(v).replace(curPrefix(), '');
    $('scale-principal').innerHTML = ['0', strip(1e7), strip(1e9), strip(1e11), strip(1e12)].map(t => `<span>${t}</span>`).join('');
  }
  for (const name of ['scheme', 'cview', 'tview']) document.querySelectorAll(`input[name="${name}"]`).forEach(el => el.addEventListener('change', () => update()));
  $('grace-type').addEventListener('change', () => update());
  $('compare-toggle').addEventListener('change', () => update());


  // ---------------- Simpan & muat simulasi (dipakai komponen React) ----------------
  function getState() {
    const values = {};
    for (const k in F) values[k] = readField(k);
    return {
      v: 1, type: radio('ltype'), scheme: radio('scheme'), basis: radio('basis'),
      currency: cur().code, graceType: $('grace-type').value, values
    };
  }
  function setState(s) {
    if (!s || s.v !== 1 || !s.values) return false;
    $('currency').value = CUR[s.currency] ? s.currency : 'IDR';
    applyCurrencyLabels();
    const T = TYPE[s.type] || TYPE.custom;
    $('lt-' + T.id).checked = true;
    renderTypeInfo(T);
    $('sch-' + (SCHEMES[s.scheme] ? s.scheme : 'anuitas')).checked = true;
    $('basis-' + (s.basis === 'dscr' ? 'dscr' : 'dsr')).checked = true;
    configureRatio();
    $('grace-type').value = s.graceType === 'cap' ? 'cap' : 'io';
    for (const k in F) if (Number.isFinite(s.values[k])) setField(k, s.values[k]);
    update('load');
    return true;
  }
  const getSummary = () => ({
    type: last.T.name,
    text: `Plafon ${abbr(last.x.principal)} · ${last.x.tenor} bln · ${SCHEMES[last.x.scheme].name} · angsuran awal ${abbr(last.act.first ? last.act.first.pay : 0)}`
  });

  // Draf lokal: input tidak hilang saat halaman dimuat ulang atau dialihkan ke halaman login.
  const DRAFT = 'kredit-draft-v1';
  let ready = false;
  function saveDraft() {
    if (!ready) return;
    try { localStorage.setItem(DRAFT, JSON.stringify(getState())); } catch (e) { /* penyimpanan diblokir */ }
  }

  // Init with KPR defaults
  applyCurrencyLabels();
  applyPreset(TYPE.kpr);
  renderTypeInfo(TYPE.kpr);
  update('init');
  try { setState(JSON.parse(localStorage.getItem(DRAFT))); } catch (e) { /* draf rusak atau tidak ada */ }
  ready = true;
  window.KreditCalc = { getState, setState, getSummary, buildFile: (kind) => (kind === 'pdf' ? buildPdf() : buildXlsx()) };
  window.dispatchEvent(new Event('kredit:ready'));
  return () => {
    ready = false;
    if (chart) chart.destroy();
    delete window.KreditCalc;
  };
};
