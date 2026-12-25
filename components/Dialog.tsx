'use client';

import { useEffect, useRef } from 'react';

export default function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="dialog-title" onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="dialog-in">
        <div className="dialog-head">
          <h2 id="dialog-title">{title}</h2>
          <button className="btn-ghost" type="button" onClick={onClose}>Tutup</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
