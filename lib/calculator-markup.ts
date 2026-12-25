// Markup statis kalkulator; perilakunya ada di public/calculator.js.
export const calculatorMarkup = `<div class="widget-container">
  <div class="widget-header">
    <h1>Kalkulator Kredit Bank Indonesia</h1>
    <p>Simulasikan kredit dengan kerangka umum perbankan Indonesia: pilih jenis kredit, atur plafon, tenor, bunga <em>fixed</em> → <em>floating</em>, masa tenggang, agunan (LTV) dan kemampuan bayar (DSR / DSCR). Nilai di luar kebiasaan tetap dihitung, tetapi ditandai beserta catatan peringatannya.</p>
  </div>

  <!-- Asisten AI (components/Assistant.tsx) -->
  <div id="assistant-slot"></div>

  <!-- Loan type -->
  <div class="type-grid" id="type-grid" role="radiogroup" aria-label="Jenis kredit"></div>
  <div class="type-info" id="type-info"></div>

  <!-- Top Controls -->
  <div class="top-bar">
    <div class="bar-group">
      <div class="segmented" role="radiogroup" aria-label="Skema bunga">
        <label><input type="radio" name="scheme" id="sch-anuitas" value="anuitas" checked><span>Anuitas</span></label>
        <label><input type="radio" name="scheme" id="sch-efektif" value="efektif"><span>Efektif (Menurun)</span></label>
        <label><input type="radio" name="scheme" id="sch-flat" value="flat"><span>Flat</span></label>
      </div>
      <label class="toggle-bar">
        <input type="checkbox" id="compare-toggle">
        <span>Tampilkan skema lain di grafik</span>
      </label>
    </div>
    <div class="bar-group">
      <label class="cur-select"><span>Mata uang</span>
        <select id="currency" aria-label="Mata uang"></select>
      </label>
      <div class="export-group" role="group" aria-label="Ekspor">
        <button class="btn-export" id="btn-xlsx" type="button">Ekspor Spreadsheet</button>
        <button class="btn-export" id="btn-pdf" type="button">Ekspor PDF</button>
        <button class="btn-export" id="btn-email" type="button">Kirim ke Email</button>
        <button class="btn-ghost" id="btn-csv" type="button">CSV</button>
      </div>
    </div>
  </div>

  <!-- Inputs -->
  <div class="section-title"><h3>Parameter Kredit</h3><small>Ketik nilai pasti (tanpa batas) atau geser slider</small></div>
  <div class="control-deck">
    <div class="control-row" data-f="principal">
      <div class="control-header"><label for="in-principal">Plafon Kredit (Pokok)</label><span class="flag"></span></div>
      <div class="input-wrap">
        <span class="input-affix cur-pfx">Rp</span>
        <input type="text" inputmode="numeric" id="in-principal" class="num-input" autocomplete="off">
      </div>
      <input type="range" id="sl-principal" min="0" max="1000" step="1" aria-label="Slider plafon kredit">
      <div class="scale" id="scale-principal"><span>0</span><span>10 jt</span><span>1 M</span><span>100 M</span><span>1 T</span></div>
      <div class="hint"><span class="msg"></span><span class="r" id="h-principal"></span></div>
    </div>

    <div class="control-row" data-f="collateral">
      <div class="control-header"><label for="in-collateral" id="lbl-collateral">Nilai Agunan / Harga Aset</label><span class="flag"></span></div>
      <div class="input-wrap">
        <span class="input-affix cur-pfx">Rp</span>
        <input type="text" inputmode="numeric" id="in-collateral" class="num-input" autocomplete="off">
      </div>
      <input type="range" id="sl-collateral" min="0" max="1000" step="1" aria-label="Slider nilai agunan">
      <div class="hint"><span class="msg">0 = tanpa agunan</span><span class="r" id="h-collateral"></span></div>
    </div>

    <div class="control-row" data-f="tenor">
      <div class="control-header"><label for="in-tenor">Tenor (Bulan)</label><span class="flag"></span></div>
      <div class="input-wrap">
        <input type="text" inputmode="numeric" id="in-tenor" class="num-input" autocomplete="off">
        <span class="input-affix suffix">bulan</span>
      </div>
      <input type="range" id="sl-tenor" min="1" max="360" step="1" aria-label="Slider tenor">
      <div class="hint"><span class="msg">Bulan penuh (mis. 66 = 5,5 thn)</span><span class="r" id="h-tenor"></span></div>
    </div>

    <div class="control-row" data-f="fixRate">
      <div class="control-header"><label for="in-fixRate" id="lbl-fixRate">Suku Bunga Fixed</label><span class="flag"></span></div>
      <div class="input-wrap">
        <input type="text" inputmode="decimal" id="in-fixRate" class="num-input" autocomplete="off">
        <span class="input-affix suffix" id="sfx-fixRate">% p.a.</span>
      </div>
      <input type="range" id="sl-fixRate" min="0" max="30" step="0.25" aria-label="Slider suku bunga fixed">
      <div class="hint"><span class="msg">Slider naik 0,25%</span><span class="r" id="h-fixRate"></span></div>
    </div>

    <div class="control-row" data-f="fixMonths">
      <div class="control-header"><label for="in-fixMonths">Masa Bunga Fixed</label><span class="flag"></span></div>
      <div class="input-wrap">
        <input type="text" inputmode="numeric" id="in-fixMonths" class="num-input" autocomplete="off">
        <span class="input-affix suffix">bulan</span>
      </div>
      <input type="range" id="sl-fixMonths" min="0" max="360" step="1" aria-label="Slider masa bunga fixed">
      <div class="hint"><span class="msg">Setelahnya berlaku floating</span><span class="r" id="h-fixMonths"></span></div>
    </div>

    <div class="control-row" data-f="floatRate">
      <div class="control-header"><label for="in-floatRate">Suku Bunga Floating</label><span class="flag"></span></div>
      <div class="input-wrap">
        <input type="text" inputmode="decimal" id="in-floatRate" class="num-input" autocomplete="off">
        <span class="input-affix suffix" id="sfx-floatRate">% p.a.</span>
      </div>
      <input type="range" id="sl-floatRate" min="0" max="30" step="0.25" aria-label="Slider suku bunga floating">
      <div class="hint"><span class="msg">Asumsi tetap setelah masa fixed</span><span class="r" id="h-floatRate"></span></div>
    </div>

    <div class="control-row" data-f="grace">
      <div class="control-header">
        <label for="in-grace">Masa Tenggang (Grace)</label>
        <span class="flag"></span>
        <select id="grace-type" class="grace-select" aria-label="Jenis masa tenggang">
          <option value="io" selected>Bayar bunga saja</option>
          <option value="cap">Kapitalisasi (Rp 0)</option>
        </select>
      </div>
      <div class="input-wrap">
        <input type="text" inputmode="numeric" id="in-grace" class="num-input" autocomplete="off">
        <span class="input-affix suffix">bulan</span>
      </div>
      <input type="range" id="sl-grace" min="0" max="359" step="1" aria-label="Slider masa tenggang">
      <div class="hint"><span class="msg">Harus kurang dari tenor</span><span class="r" id="h-grace"></span></div>
    </div>

    <div class="control-row" data-f="extra">
      <div class="control-header"><label for="in-extra">Pelunasan Sebagian / Bulan</label><span class="flag"></span></div>
      <div class="input-wrap">
        <span class="input-affix cur-pfx">Rp</span>
        <input type="text" inputmode="numeric" id="in-extra" class="num-input" autocomplete="off">
      </div>
      <input type="range" id="sl-extra" min="0" max="1000" step="1" aria-label="Slider pelunasan sebagian">
      <div class="hint"><span class="msg">Tambahan pokok setelah masa tenggang</span><span class="r" id="h-extra"></span></div>
    </div>

    <div class="control-row" data-f="provisi">
      <div class="control-header"><label for="in-provisi">Biaya Provisi</label><span class="flag"></span></div>
      <div class="input-wrap">
        <input type="text" inputmode="decimal" id="in-provisi" class="num-input" autocomplete="off">
        <span class="input-affix suffix">% plafon</span>
      </div>
      <input type="range" id="sl-provisi" min="0" max="5" step="0.25" aria-label="Slider biaya provisi">
      <div class="hint"><span class="msg">Dipotong saat pencairan</span><span class="r" id="h-provisi"></span></div>
    </div>

    <div class="control-row" data-f="admin">
      <div class="control-header"><label for="in-admin">Biaya Administrasi</label><span class="flag"></span></div>
      <div class="input-wrap">
        <span class="input-affix cur-pfx">Rp</span>
        <input type="text" inputmode="numeric" id="in-admin" class="num-input" autocomplete="off">
      </div>
      <input type="range" id="sl-admin" min="0" max="1000" step="1" aria-label="Slider biaya administrasi">
      <div class="hint"><span class="msg">Biaya sekali bayar</span><span class="r" id="h-admin"></span></div>
    </div>

    <div class="control-row" data-f="ratio">
      <div class="control-header">
        <label for="in-ratio" id="lbl-ratio">Batas DSR</label>
        <span class="flag"></span>
        <div class="segmented subtle mini" role="radiogroup" aria-label="Basis kelayakan">
          <label><input type="radio" name="basis" id="basis-dsr" value="dsr" checked><span>DSR</span></label>
          <label><input type="radio" name="basis" id="basis-dscr" value="dscr"><span>DSCR</span></label>
        </div>
      </div>
      <div class="input-wrap">
        <input type="text" inputmode="decimal" id="in-ratio" class="num-input" autocomplete="off">
        <span class="input-affix suffix" id="sfx-ratio">% penghasilan</span>
      </div>
      <input type="range" id="sl-ratio" min="10" max="80" step="1" aria-label="Slider batas rasio kelayakan">
      <div class="hint"><span class="msg" id="m-ratio"></span><span class="r" id="h-ratio"></span></div>
    </div>

    <div class="control-row" data-f="income">
      <div class="control-header"><label for="in-income" id="lbl-income">Penghasilan Bersih / Bulan</label><span class="flag"></span></div>
      <div class="input-wrap">
        <span class="input-affix cur-pfx">Rp</span>
        <input type="text" inputmode="numeric" id="in-income" class="num-input" autocomplete="off">
      </div>
      <input type="range" id="sl-income" min="0" max="1000" step="1" aria-label="Slider penghasilan">
      <div class="hint"><span class="msg" id="m-income">0 = tidak diuji</span><span class="r" id="h-income"></span></div>
    </div>
  </div>

  <!-- Active Model Banner -->
  <div class="model-banner" id="model-banner"></div>

  <!-- KPI Cards -->
  <div class="kpi-grid">
    <div class="kpi-card">
      <span class="kpi-label" id="lbl-pmt">Angsuran per Bulan</span>
      <span class="kpi-value" id="kpi-monthly">Rp 0</span>
      <span class="kpi-sub" id="kpi-monthly-sub"></span>
    </div>
    <div class="kpi-card interest">
      <span class="kpi-label">Total Bunga</span>
      <span class="kpi-value" id="kpi-interest" style="color: var(--interest);">Rp 0</span>
      <span class="kpi-sub" id="kpi-interest-sub"></span>
    </div>
    <div class="kpi-card principal">
      <span class="kpi-label">Total Pembayaran + Biaya</span>
      <span class="kpi-value" id="kpi-total">Rp 0</span>
      <span class="kpi-sub" id="kpi-total-sub"></span>
    </div>
    <div class="kpi-card cost">
      <span class="kpi-label">Biaya Kredit Efektif</span>
      <span class="kpi-value" id="kpi-irr">0%</span>
      <span class="kpi-sub" id="kpi-irr-sub"></span>
    </div>
  </div>

  <!-- Savings: Efektif vs Anuitas -->
  <div class="save-panel" id="save-panel">
    <div class="save-hero">
      <div class="lbl">Hemat bunga: skema Efektif vs Anuitas</div>
      <div class="big" id="save-big">Rp 0</div>
      <div class="sub" id="save-sub"></div>
    </div>
    <div class="save-grid">
      <div class="save-item"><span class="lbl">Total bunga Anuitas</span><span class="val" id="save-ann"></span><span class="sub" id="save-ann-sub"></span></div>
      <div class="save-item"><span class="lbl">Total bunga Efektif</span><span class="val" id="save-eff"></span><span class="sub" id="save-eff-sub"></span></div>
      <div class="save-item"><span class="lbl">Angsuran awal lebih berat</span><span class="val" id="save-first"></span><span class="sub" id="save-first-sub"></span></div>
    </div>
    <p class="save-note" id="save-note"></p>
  </div>

  <!-- Eligibility -->
  <div class="dscr-panel">
    <div class="dscr-panel-header">
      <span id="elig-title">Kelayakan Kredit (Basis Angsuran Kontraktual)</span>
      <span id="elig-basis" style="font-family: var(--ff-mono); font-size: 12px;"></span>
    </div>
    <div class="dscr-grid">
      <div class="dscr-item" id="e-ltv-box"><span class="lbl">LTV (Plafon ÷ Agunan)</span><span class="val" id="e-ltv"></span><span class="sub" id="e-ltv-sub"></span></div>
      <div class="dscr-item"><span class="lbl">Angsuran Tertinggi</span><span class="val" id="e-peak"></span><span class="sub" id="e-peak-sub"></span></div>
      <div class="dscr-item"><span class="lbl" id="e-req-lbl">Penghasilan Minimum</span><span class="val" id="e-req"></span><span class="sub" id="e-req-sub"></span></div>
      <div class="dscr-item" id="e-act-box"><span class="lbl" id="e-act-lbl">DSR Aktual</span><span class="val" id="e-act"></span><span class="sub" id="e-act-sub"></span></div>
    </div>
  </div>

  <!-- Warnings (above trajectory chart) -->
  <div class="warn-box" id="warn-box" role="status" aria-live="polite"></div>

  <!-- Chart -->
  <div class="chart-header">
    <h3 id="chart-title">Trajektori Sisa Pokok &amp; Akumulasi Bunga</h3>
    <div class="segmented subtle" role="radiogroup" aria-label="Tampilan grafik">
      <label><input type="radio" name="cview" id="cv-balance" value="balance" checked><span>Sisa Pokok</span></label>
      <label><input type="radio" name="cview" id="cv-payment" value="payment"><span>Angsuran (Pokok vs Bunga)</span></label>
    </div>
  </div>
  <div class="widget-viewport">
    <canvas id="loanChart" aria-label="Grafik simulasi kredit"></canvas>
  </div>

  <!-- Scheme comparison -->
  <div>
    <div class="table-header-bar"><h3>Perbandingan Skema Bunga</h3><small style="font-size:12px;color:var(--on-surface-variant)">Parameter sama, hanya cara perhitungan bunga yang berbeda</small></div>
    <div class="table-wrapper free">
      <table class="cmp">
        <thead id="cmp-head"></thead>
        <tbody id="cmp-body"></tbody>
      </table>
    </div>
  </div>

  <!-- Schedule Table -->
  <div>
    <div class="table-header-bar">
      <h3 id="table-title">Ringkasan Tahunan</h3>
      <div class="segmented subtle" role="radiogroup" aria-label="Rincian tabel">
        <label><input type="radio" name="tview" id="tv-yearly" value="yearly" checked><span>Tahunan</span></label>
        <label><input type="radio" name="tview" id="tv-monthly" value="monthly"><span>Bulanan</span></label>
      </div>
    </div>
    <div class="table-wrapper">
      <table>
        <thead id="schedule-head"></thead>
        <tbody id="schedule-body"></tbody>
      </table>
    </div>
  </div>

  <div class="footnote">
    <p><strong>Catatan:</strong> Kisaran "tipikal" (tenor, suku bunga, LTV, DSR/DSCR, masa tenggang) adalah gambaran umum praktik perbankan Indonesia dan ketentuan program pemerintah (FLPP, KUR); kebijakan tiap bank, profil debitur, hasil SLIK OJK dan regulasi terbaru dapat berbeda. Suku bunga pasar adalah perkiraan, bukan penawaran.</p>
    <p><strong>Anuitas</strong> dihitung ulang (re-amortisasi) pada sisa pokok dan sisa tenor setiap kali suku bunga berubah dari fixed ke floating. <strong>Flat</strong> menghitung bunga dari plafon awal. Kelayakan DSR/DSCR memakai angsuran kontraktual tertinggi (tanpa pelunasan sebagian) sehingga masa tenggang tidak menyamarkan kemampuan bayar. Penalti pelunasan dipercepat, asuransi, notaris dan appraisal tidak dimodelkan. Pilihan mata uang hanya mengubah simbol dan format angka (tidak ada konversi kurs); norma jenis kredit (plafon KUR, FLPP, dsb.) dinilai dalam Rupiah.</p>
  </div>
</div>
<div class="toast" id="toast"></div>`;
