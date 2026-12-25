'use client';

import { useRef, useState } from 'react';
import { MAX_IMPORT, parseShared, toHash, toJson, type Shared } from '@/lib/share';
import Dialog from './Dialog';

export function ShareDialog({ shared, onClose }: { shared: Shared; onClose: () => void }) {
  const [note, setNote] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const link = window.location.origin + '/' + toHash(shared);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setNote('Tautan disalin.');
    } catch {
      input.current?.select();
      setNote('Salin otomatis ditolak browser. Tautan sudah dipilih, tekan Ctrl+C.');
    }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([toJson(shared)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `parameter-kredit_${shared.state.type}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setNote('File parameter diunduh.');
  };

  return (
    <Dialog title="Bagikan parameter" onClose={onClose}>
      <p>Siapa pun yang membuka tautan ini mendapat salinan parameter Anda saat ini, termasuk nilai penghasilan, tanpa perlu login.</p>
      <input ref={input} id="share-link" readOnly value={link} aria-label="Tautan parameter" onFocus={(e) => e.target.select()} />
      <div className="dialog-actions">
        <button className="btn-export" type="button" onClick={copy}>Salin tautan</button>
        <button className="btn-ghost" type="button" onClick={download}>Unduh file (.json)</button>
      </div>
      <p className="dialog-note" role="status">{note}</p>
    </Dialog>
  );
}

export function ImportDialog({ onImport, onClose }: { onImport: (s: Shared) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const apply = (raw: string) => {
    const shared = parseShared(raw);
    if (shared) onImport(shared);
    else setError('Parameter tidak dikenali. Pastikan tautan atau filenya utuh dan berasal dari kalkulator ini.');
  };

  return (
    <Dialog title="Impor parameter" onClose={onClose}>
      <p>Tempel tautan yang Anda terima, atau pilih file .json hasil unduhan.</p>
      <form onSubmit={(e) => { e.preventDefault(); apply(text); }}>
        <input id="import-link" value={text} onChange={(e) => { setText(e.target.value); setError(''); }} required
          aria-label="Tautan parameter" placeholder="https://…/#p=…" autoComplete="off" />
        <div className="dialog-actions">
          <button className="btn-export" type="submit">Muat tautan</button>
          <label className="btn-ghost file-btn">Pilih file .json
            <input type="file" accept=".json,application/json" onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) apply(file.size > MAX_IMPORT ? '' : await file.text());
            }} />
          </label>
        </div>
      </form>
      <p className="dialog-note error" role="status">{error}</p>
    </Dialog>
  );
}
