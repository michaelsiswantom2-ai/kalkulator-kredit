'use client';

import { SignInButton, SignUpButton, UserButton, useClerk, useUser } from '@clerk/nextjs';
import { useCallback, useEffect, useRef, useState } from 'react';
import { parseShared, type Shared } from '@/lib/share';
import { MAX_NAME, type Simulation } from '@/lib/simulation';
import EmailDialog from './EmailDialog';
import { ImportDialog, ShareDialog } from './ShareDialogs';

async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch('/api/simulations' + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet.');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? 'Terjadi kesalahan di server. Coba lagi.');
  return data as T;
}

const date = (s: string) => new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

// Nama dan simulasi yang sedang dibuka, disimpan per tab agar tidak hilang saat login memuat ulang halaman.
type Current = { id: string | null; name: string };
const CURRENT = 'kredit-current-v1';
const NONE: Current = { id: null, name: '' };

export default function SavedSimulations() {
  const { isLoaded, isSignedIn, user } = useUser();
  const userId = user?.id ?? null;
  const clerk = useClerk();
  const [items, setItems] = useState<Simulation[] | null>(null);
  const [open, setOpen] = useState(false);
  const [{ id: activeId, name }, setCurrentState] = useState<Current>(NONE);
  const [dialog, setDialog] = useState<{ kind: 'import' | 'email' } | { kind: 'share'; shared: Shared } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error?: boolean; undo?: () => void } | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const setCurrent = useCallback((c: Current) => {
    setCurrentState(c);
    try { sessionStorage.setItem(CURRENT, JSON.stringify(c)); } catch { /* penyimpanan diblokir */ }
  }, []);
  useEffect(() => {
    try {
      const c = JSON.parse(sessionStorage.getItem(CURRENT) ?? 'null');
      if (typeof c?.name === 'string') setCurrentState({ id: typeof c.id === 'string' ? c.id : null, name: c.name });
    } catch { /* penyimpanan diblokir */ }
  }, []);

  const active = items?.find((i) => i.id === activeId) ?? null;

  const run = useCallback(async (fn: () => Promise<string | void>) => {
    setBusy(true);
    setMsg(null);
    try {
      const text = await fn();
      if (text) setMsg({ text });
    } catch (e) {
      setMsg({ text: (e as Error).message, error: true });
    } finally {
      setBusy(false);
    }
  }, []);

  // Daftar milik akun sebelumnya selalu dibuang. Nama yang sudah diketik sebelum login dipertahankan.
  const lastUser = useRef<string | null>(null);
  useEffect(() => {
    if (!isLoaded) return;
    const left = lastUser.current !== null && lastUser.current !== userId;
    lastUser.current = userId;
    setItems(null);
    setRenaming(null);
    setDeleting(null);
    if (left) {
      setCurrent(NONE);
      setMsg(null);
      setDialog(null);
      setOpen(false);
    }
    if (!userId) return;
    let stale = false;
    api<{ simulations: Simulation[] }>('')
      .then((r) => { if (!stale) setItems(r.simulations); })
      .catch((e) => { if (!stale) setMsg({ text: e.message, error: true }); });
    return () => { stale = true; };
  }, [isLoaded, userId, setCurrent]);

  const applyShared = useCallback((shared: Shared) => {
    const calc = window.KreditCalc;
    if (!calc) return;
    const before = calc.getState();
    calc.setState(shared.state);
    setCurrent({ id: null, name: shared.name });
    setDialog(null);
    setMsg({
      text: `Parameter ${shared.name ? `"${shared.name}" ` : ''}dimuat.`,
      undo: () => { window.KreditCalc?.setState(before); setCurrent(NONE); setMsg({ text: 'Parameter sebelumnya dikembalikan.' }); }
    });
  }, [setCurrent]);

  // Tautan "#p=…": dimuat setelah kalkulator siap, lalu dihapus dari alamat supaya muat ulang tidak menimpa perubahan.
  useEffect(() => {
    const open = () => {
      if (!window.KreditCalc || !window.location.hash.startsWith('#p=')) return;
      const shared = parseShared(window.location.hash);
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      if (shared) applyShared(shared);
      else setMsg({ text: 'Tautan parameter rusak atau tidak lengkap.', error: true });
    };
    const email = () => setDialog({ kind: 'email' });
    const apply = (e: Event) => applyShared((e as CustomEvent<Shared>).detail);
    open();
    window.addEventListener('kredit:ready', open);
    window.addEventListener('hashchange', open);
    window.addEventListener('kredit:email', email);
    window.addEventListener('kredit:apply', apply);
    return () => {
      window.removeEventListener('kredit:ready', open);
      window.removeEventListener('hashchange', open);
      window.removeEventListener('kredit:email', email);
      window.removeEventListener('kredit:apply', apply);
    };
  }, [applyShared]);

  const share = () => {
    const calc = window.KreditCalc;
    if (calc) setDialog({ kind: 'share', shared: { name: name.trim(), state: calc.getState() } });
  };

  const account = user?.primaryEmailAddress?.emailAddress ?? '';
  const wantsLogin = dialog?.kind === 'email' && isLoaded && !isSignedIn;
  useEffect(() => {
    if (!wantsLogin) return;
    setDialog(null);
    setMsg({ text: 'Masuk dulu untuk mengirim ke email.' });
    clerk.openSignIn();
  }, [wantsLogin, clerk]);

  const reload = () => run(async () => { setItems((await api<{ simulations: Simulation[] }>('')).simulations); });
  const put = (s: Simulation) => setItems((l) => [s, ...(l ?? []).filter((i) => i.id !== s.id)]);

  const save = (asNew: boolean) => {
    if (!isSignedIn) { clerk.openSignIn(); return; }
    run(async () => {
      const calc = window.KreditCalc;
      if (!calc) throw new Error('Kalkulator belum siap. Coba lagi sebentar.');
      const summary = calc.getSummary();
      const body = { name: name.trim() || `${summary.type} ${date(new Date().toISOString())}`, state: calc.getState(), summary };
      const { simulation } = active && !asNew
        ? await api<{ simulation: Simulation }>('/' + active.id, 'PATCH', body)
        : await api<{ simulation: Simulation }>('', 'POST', body);
      put(simulation);
      setCurrent({ id: simulation.id, name: simulation.name });
      return `"${simulation.name}" tersimpan.`;
    });
  };

  const load = (s: Simulation) => {
    if (!window.KreditCalc?.setState(s.state)) {
      setMsg({ text: 'Simulasi ini tidak dapat dibuka.', error: true });
      return;
    }
    setCurrent({ id: s.id, name: s.name });
    setOpen(false);
    setMsg({ text: `"${s.name}" dibuka.` });
  };

  const rename = () => renaming && run(async () => {
    const { simulation } = await api<{ simulation: Simulation }>('/' + renaming.id, 'PATCH', { name: renaming.name });
    setItems((l) => (l ?? []).map((i) => (i.id === simulation.id ? simulation : i)));
    if (simulation.id === activeId) setCurrent({ id: simulation.id, name: simulation.name });
    setRenaming(null);
    return 'Nama diganti.';
  });

  const remove = (id: string) => run(async () => {
    await api('/' + id, 'DELETE');
    setItems((l) => (l ?? []).filter((i) => i.id !== id));
    if (id === activeId) setCurrent(NONE);
    setDeleting(null);
    return 'Simulasi dihapus.';
  });

  return (
    <header className="site-bar">
      <div className="site-bar-in">
        <form className="save-form" onSubmit={(e) => { e.preventDefault(); save(false); }}>
          <input id="sim-name" value={name} maxLength={MAX_NAME} onChange={(e) => setCurrent({ id: activeId, name: e.target.value })}
            placeholder="Nama simulasi" aria-label="Nama simulasi" autoComplete="off" />
          <button className="btn-export" type="submit" disabled={busy || !isLoaded}>{active ? 'Simpan perubahan' : 'Simpan'}</button>
          {active && <button className="btn-ghost" type="button" disabled={busy} onClick={() => save(true)}>Simpan sebagai baru</button>}
        </form>
        <div className="account">
          <button className="btn-ghost" type="button" onClick={share}>Bagikan</button>
          <button className="btn-ghost" type="button" onClick={() => setDialog({ kind: 'import' })}>Impor</button>
          {isLoaded && isSignedIn && (
            <>
              <button className="btn-ghost" type="button" aria-expanded={open} aria-controls="saved-list" onClick={() => setOpen(!open)}>
                Simulasi Tersimpan{items ? ` (${items.length})` : ''}
              </button>
              <UserButton />
            </>
          )}
          {isLoaded && !isSignedIn && (
            <>
              <SignInButton mode="modal"><button className="btn-ghost" type="button">Masuk</button></SignInButton>
              <SignUpButton mode="modal"><button className="btn-ghost" type="button">Daftar</button></SignUpButton>
            </>
          )}
        </div>
      </div>
      <p className={'save-msg' + (msg?.error ? ' error' : '')} role="status">
        {msg?.text ?? (isLoaded && !isSignedIn ? 'Kalkulator bebas dipakai. Masuk untuk menyimpan simulasi ke akun Anda.' : '')}
        {msg?.undo && <button className="link-btn" type="button" onClick={msg.undo}>Batalkan</button>}
      </p>
      {open && (
        <section id="saved-list" className="saved" aria-label="Simulasi tersimpan">
          {!items && (msg?.error
            ? <button className="btn-ghost" type="button" disabled={busy} onClick={reload}>Muat ulang daftar</button>
            : <p>Memuat…</p>)}
          {items?.length === 0 && <p>Belum ada simulasi. Atur kalkulator, beri nama, lalu tekan Simpan.</p>}
          <ul>
            {items?.map((s) => (
              <li key={s.id} className={s.id === activeId ? 'active' : ''}>
                {renaming?.id === s.id ? (
                  <form onSubmit={(e) => { e.preventDefault(); rename(); }}>
                    <input value={renaming.name} maxLength={MAX_NAME} required autoFocus aria-label="Nama baru"
                      onChange={(e) => setRenaming({ id: s.id, name: e.target.value })} />
                    <button className="btn-export" type="submit" disabled={busy}>Simpan nama</button>
                    <button className="btn-ghost" type="button" onClick={() => setRenaming(null)}>Batal</button>
                  </form>
                ) : (
                  <>
                    <div className="saved-info">
                      <strong>{s.name}</strong>
                      <span>{s.summary.type} · {s.summary.text}</span>
                      <small>Diperbarui {date(s.updatedAt)}</small>
                    </div>
                    <div className="saved-actions">
                      {deleting === s.id ? (
                        <>
                          <button className="btn-danger" type="button" disabled={busy} onClick={() => remove(s.id)}>Ya, hapus</button>
                          <button className="btn-ghost" type="button" onClick={() => setDeleting(null)}>Batal</button>
                        </>
                      ) : (
                        <>
                          <button className="btn-export" type="button" onClick={() => load(s)}>Buka</button>
                          <button className="btn-ghost" type="button" onClick={() => setRenaming({ id: s.id, name: s.name })}>Ganti nama</button>
                          <button className="btn-ghost" type="button" onClick={() => setDeleting(s.id)}>Hapus</button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {dialog?.kind === 'share' && <ShareDialog shared={dialog.shared} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'import' && <ImportDialog onImport={applyShared} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'email' && isSignedIn && (
        <EmailDialog account={account} onClose={() => setDialog(null)}
          onSent={(to) => { setDialog(null); setMsg({ text: `Email terkirim ke ${to}.` }); }} />
      )}
    </header>
  );
}
