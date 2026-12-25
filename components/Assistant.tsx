'use client';

import { useChat } from '@ai-sdk/react';
import { useClerk, useUser } from '@clerk/nextjs';
import { DefaultChatTransport } from 'ai/ui';
import { useEffect, useRef, useState } from 'react';
import type { AssistantMessage, Recommendation } from '@/lib/assistant';
import { LOAN_TYPES } from '@/lib/loan-types';
import type { Shared } from '@/lib/share';
import { MAX_QUESTION } from '@/lib/simulation';

const STORE = 'kredit-asisten-v1';
const STARTERS = [
  'Saya karyawan dan mau membeli rumah pertama.',
  'Usaha saya butuh tambahan stok barang.',
  'Saya mau membeli ruko untuk disewakan.',
  'Cicilan KPR saya naik setelah bunga floating.'
];
const transport = new DefaultChatTransport<AssistantMessage>({ api: '/api/assistant' });

// Galat dari API berupa JSON { error }; galat di tengah aliran sudah berupa kalimat.
function errorText(error: Error) {
  const raw = 'responseBody' in error && typeof error.responseBody === 'string' ? error.responseBody : error.message;
  try {
    return String(JSON.parse(raw).error);
  } catch {
    return /^Asisten /.test(raw) ? raw : 'Tidak dapat menghubungi asisten. Periksa koneksi lalu coba lagi.';
  }
}

const rp = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

function toShared(rec: Recommendation): Shared | null {
  const type = LOAN_TYPES.find((t) => t.id === rec.jenis);
  if (!type?.d) return null;
  const maxTenor = type.r.tenor?.[1] ?? Infinity;
  const { scheme, graceType, ...values } = type.d as Record<string, number> & { scheme: string; graceType: string };
  const next: Record<string, number> = { ...values };
  if (rec.plafon) next.principal = rec.plafon;
  if (rec.nilaiAgunan) next.collateral = rec.nilaiAgunan;
  if (rec.penghasilanBulanan) next.income = rec.penghasilanBulanan;
  if (rec.tenorBulan) {
    next.tenor = Math.min(rec.tenorBulan, maxTenor);
    if (type.d.fixMonths === type.d.tenor) next.fixMonths = next.tenor; // bunga tetap sepanjang tenor
  }
  return { name: '', state: { v: 1, type: type.id, scheme, graceType, basis: type.basis ?? 'dsr', currency: 'IDR', values: next } };
}

function RecommendationCard({ rec }: { rec: Recommendation }) {
  const type = LOAN_TYPES.find((t) => t.id === rec.jenis);
  const shared = toShared(rec);
  if (!type || !shared) return null;
  const facts = [
    rec.plafon && `Plafon ${rp(rec.plafon)}`,
    rec.nilaiAgunan && `Agunan ${rp(rec.nilaiAgunan)}`,
    rec.tenorBulan && `Tenor ${shared.state.values.tenor} bulan`,
    rec.penghasilanBulanan && `${type.basis === 'dscr' ? 'NOI' : 'Penghasilan'} ${rp(rec.penghasilanBulanan)}/bulan`
  ].filter(Boolean);
  return (
    <div className="ai-rec">
      <strong>{type.full}</strong>
      <p>{rec.alasan}</p>
      <p><b>Perhatikan:</b> {rec.risiko}</p>
      {rec.alternatif && <p><b>Alternatif:</b> {rec.alternatif}</p>}
      {facts.length > 0 && <p className="ai-facts">{facts.join(' · ')}</p>}
      <button className="btn-export" type="button" onClick={() => window.dispatchEvent(new CustomEvent('kredit:apply', { detail: shared }))}>
        Simulasikan {type.name}
      </button>
      <small>Parameter lain diisi dengan nilai tipikal.</small>
    </div>
  );
}

export default function Assistant() {
  const { isLoaded, isSignedIn, user } = useUser();
  const clerk = useClerk();
  const { messages, setMessages, sendMessage, regenerate, stop, status, error, clearError } = useChat<AssistantMessage>({ transport });
  const [input, setInput] = useState('');
  const [restored, setRestored] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const busy = status === 'submitted' || status === 'streaming';
  const userId = user?.id ?? null;

  // Disimpan per tab: login memuat ulang halaman, dan pertanyaan yang sudah diketik tidak boleh hilang.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? 'null');
      if (Array.isArray(saved?.messages)) setMessages(saved.messages);
      if (typeof saved?.input === 'string') setInput(saved.input);
    } catch { /* penyimpanan diblokir */ }
    setRestored(true);
  }, [setMessages]);
  useEffect(() => {
    if (!restored || busy) return;
    try { sessionStorage.setItem(STORE, JSON.stringify({ messages, input })); } catch { /* penyimpanan diblokir */ }
  }, [restored, busy, messages, input]);

  const reset = () => { stop(); clearError(); setMessages([]); setInput(''); };

  // Percakapan berisi data keuangan pribadi: buang saat pengguna keluar atau berganti akun.
  const lastUser = useRef<string | null>(null);
  useEffect(() => {
    if (!isLoaded) return;
    if (lastUser.current !== null && lastUser.current !== userId) reset();
    lastUser.current = userId;
  });

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages, status]);

  const ask = (text: string) => {
    const question = text.trim();
    if (!question || busy || !isLoaded) return;
    if (!isSignedIn) { setInput(question); clerk.openSignIn(); return; }
    setInput('');
    sendMessage({ text: question });
  };

  return (
    <section className="ai-box" aria-labelledby="ai-title">
      <div className="ai-head">
        <div>
          <h2 id="ai-title">Asisten AI: kredit apa yang cocok?</h2>
          <p>Ceritakan kebutuhan Anda, dan asisten membantu memilih jenis kreditnya.</p>
        </div>
        {messages.length > 0 && <button className="btn-ghost" type="button" onClick={reset}>Percakapan baru</button>}
      </div>

      {messages.length > 0 ? (
        <div className="ai-log" ref={log} role="log" aria-label="Percakapan dengan asisten" tabIndex={0}>
          {messages.map((m) => (
            <div key={m.id} className={'ai-msg ' + m.role}>
              {m.parts.map((part, i) => {
                if (part.type === 'text') return part.text.trim() ? <p key={i}>{part.text.trim()}</p> : null;
                if (part.type === 'tool-rekomendasikan' && part.state === 'output-available') return <RecommendationCard key={i} rec={part.input} />;
                return null;
              })}
            </div>
          ))}
          {status === 'submitted' && <p className="ai-wait">Asisten sedang berpikir…</p>}
        </div>
      ) : (
        <div className="ai-starters">
          {STARTERS.map((s) => <button key={s} className="btn-ghost" type="button" disabled={!isLoaded} onClick={() => ask(s)}>{s}</button>)}
        </div>
      )}

      {error && (
        <p className="ai-error" role="alert">
          {errorText(error)}
          <button className="link-btn" type="button" onClick={() => regenerate()}>Coba lagi</button>
        </p>
      )}

      <form className="ai-form" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
        <textarea id="ai-input" rows={2} maxLength={MAX_QUESTION} value={input} onChange={(e) => setInput(e.target.value)}
          aria-label="Pertanyaan untuk asisten" placeholder="Contoh: gaji saya 12 juta, mau beli rumah 600 juta"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(input); } }} />
        {busy
          ? <button className="btn-ghost" type="button" onClick={() => stop()}>Hentikan</button>
          : <button className="btn-export" type="submit" disabled={!isLoaded || !input.trim()}>{isLoaded && !isSignedIn ? 'Masuk & tanya' : 'Tanya'}</button>}
      </form>
      <p className="ai-disclaimer">
        <strong>Penting:</strong> jawaban dibuat oleh AI dan bisa keliru. Ini informasi umum, bukan nasihat keuangan, penawaran, atau
        persetujuan kredit. Pastikan syarat, bunga, dan biaya langsung ke bank berizin OJK sebelum mengambil keputusan. Percakapan
        diproses oleh penyedia AI pihak ketiga; jangan tuliskan NIK, nomor rekening, atau kata sandi.
      </p>
    </section>
  );
}
