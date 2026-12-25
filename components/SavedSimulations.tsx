'use client';

import { SignInButton, SignUpButton, UserButton, useAuth, useClerk } from '@clerk/nextjs';
import { useCallback, useEffect, useState } from 'react';
import { MAX_NAME, type Simulation } from '@/lib/simulation';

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

export default function SavedSimulations() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const clerk = useClerk();
  const [items, setItems] = useState<Simulation[] | null>(null);
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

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

  // Data milik akun sebelumnya selalu dibuang saat pengguna berganti.
  useEffect(() => {
    setItems(null);
    setActiveId(null);
    setName('');
    setMsg(null);
    setRenaming(null);
    setDeleting(null);
    if (!userId) { setOpen(false); return; }
    let stale = false;
    api<{ simulations: Simulation[] }>('')
      .then((r) => { if (!stale) setItems(r.simulations); })
      .catch((e) => { if (!stale) setMsg({ text: e.message, error: true }); });
    return () => { stale = true; };
  }, [userId]);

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
      setActiveId(simulation.id);
      setName(simulation.name);
      return `"${simulation.name}" tersimpan.`;
    });
  };

  const load = (s: Simulation) => {
    if (!window.KreditCalc?.setState(s.state)) {
      setMsg({ text: 'Simulasi ini tidak dapat dibuka.', error: true });
      return;
    }
    setActiveId(s.id);
    setName(s.name);
    setOpen(false);
    setMsg({ text: `"${s.name}" dibuka.` });
  };

  const rename = () => renaming && run(async () => {
    const { simulation } = await api<{ simulation: Simulation }>('/' + renaming.id, 'PATCH', { name: renaming.name });
    setItems((l) => (l ?? []).map((i) => (i.id === simulation.id ? simulation : i)));
    if (simulation.id === activeId) setName(simulation.name);
    setRenaming(null);
    return 'Nama diganti.';
  });

  const remove = (id: string) => run(async () => {
    await api('/' + id, 'DELETE');
    setItems((l) => (l ?? []).filter((i) => i.id !== id));
    if (id === activeId) { setActiveId(null); setName(''); }
    setDeleting(null);
    return 'Simulasi dihapus.';
  });

  return (
    <header className="site-bar">
      <div className="site-bar-in">
        <form className="save-form" onSubmit={(e) => { e.preventDefault(); save(false); }}>
          <input id="sim-name" value={name} maxLength={MAX_NAME} onChange={(e) => setName(e.target.value)}
            placeholder="Nama simulasi" aria-label="Nama simulasi" autoComplete="off" />
          <button className="btn-export" type="submit" disabled={busy || !isLoaded}>{active ? 'Simpan perubahan' : 'Simpan'}</button>
          {active && <button className="btn-ghost" type="button" disabled={busy} onClick={() => save(true)}>Simpan sebagai baru</button>}
        </form>
        <div className="account">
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
    </header>
  );
}
