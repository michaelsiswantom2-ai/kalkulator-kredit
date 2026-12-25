'use client';

import { useState } from 'react';
import { MAX_ATTACHMENTS } from '@/lib/simulation';
import type { ExportKind } from './Calculator';
import Dialog from './Dialog';

const KINDS: [ExportKind, string][] = [['pdf', 'PDF'], ['xlsx', 'Spreadsheet (.xlsx)']];

export default function EmailDialog({ account, onSent, onClose }: { account: string; onSent: (to: string) => void; onClose: () => void }) {
  const [to, setTo] = useState(account);
  const [kinds, setKinds] = useState<ExportKind[]>(['pdf']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async () => {
    setBusy(true);
    setError('');
    try {
      const calc = window.KreditCalc;
      if (!calc) throw new Error('Kalkulator belum siap. Coba lagi sebentar.');
      const form = new FormData();
      form.set('to', to.trim());
      let size = 0;
      for (const [kind] of KINDS) {
        if (!kinds.includes(kind)) continue;
        const { filename, blob } = await calc.buildFile(kind);
        size += blob.size;
        form.set(kind, blob, filename);
      }
      if (size > MAX_ATTACHMENTS) throw new Error('Lampiran terlalu besar. Kirim satu format saja.');
      const res = await fetch('/api/email', { method: 'POST', body: form })
        .catch(() => { throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet.'); });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? 'Email gagal dikirim. Coba lagi nanti.');
      onSent(to.trim());
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Dialog title="Kirim ke email" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); send(); }}>
        <label htmlFor="email-to">Alamat penerima</label>
        <input id="email-to" type="email" required maxLength={254} value={to} onChange={(e) => setTo(e.target.value)} />
        <fieldset>
          <legend>Lampiran</legend>
          {KINDS.map(([kind, label]) => (
            <label key={kind}>
              <input type="checkbox" checked={kinds.includes(kind)}
                onChange={(e) => setKinds(e.target.checked ? [...kinds, kind] : kinds.filter((k) => k !== kind))} /> {label}
            </label>
          ))}
        </fieldset>
        <p className="dialog-hint">Penerima akan melihat email akun Anda ({account}). Maksimal 10 email per hari.</p>
        <div className="dialog-actions">
          <button className="btn-export" type="submit" disabled={busy || !kinds.length}>{busy ? 'Mengirim…' : 'Kirim'}</button>
        </div>
      </form>
      <p className="dialog-note error" role="status">{error}</p>
    </Dialog>
  );
}
