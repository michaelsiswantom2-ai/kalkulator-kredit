'use client';

import { memo, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { calculatorMarkup } from '@/lib/calculator-markup';
import { LOAN_TYPES, type LoanType } from '@/lib/loan-types';
import type { CalcState, Summary } from '@/lib/simulation';
import Assistant from './Assistant';

export type ExportKind = 'pdf' | 'xlsx';

declare global {
  interface Window {
    initKreditCalc?: (types: LoanType[]) => () => void;
    KreditCalc?: {
      getState(): CalcState;
      setState(s: CalcState): boolean;
      getSummary(): Summary;
      buildFile(kind: ExportKind): Promise<{ filename: string; blob: Blob }>;
    };
  }
}

const html = { __html: calculatorMarkup };

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = () => resolve();
    el.onerror = () => { el.remove(); reject(new Error(src)); };
    document.body.appendChild(el);
  });
}

// Skrip dimuat sekali per halaman. Komponen ini bisa dipasang ulang kapan saja (Clerk menyegarkan
// halaman setelah login), jadi kalkulator harus diinisialisasi tepat sekali untuk tiap markup.
let scripts: Promise<void> | undefined;
function loadScripts() {
  scripts ??= loadScript('/vendor/chart.umd.js')
    .then(() => loadScript('/calculator.js'))
    .catch((e) => { scripts = undefined; throw e; });
  return scripts;
}

function Calculator() {
  const [failed, setFailed] = useState(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setSlot(document.getElementById('assistant-slot'));
    let cancelled = false;
    let destroy: (() => void) | undefined;
    loadScripts().then(
      () => { if (!cancelled) destroy = window.initKreditCalc!(LOAN_TYPES); },
      () => { if (!cancelled) setFailed(true); }
    );
    return () => { cancelled = true; destroy?.(); };
  }, []);

  return (
    <>
      {failed && <p className="load-error" role="alert">Kalkulator gagal dimuat. Periksa koneksi lalu muat ulang halaman.</p>}
      <div dangerouslySetInnerHTML={html} suppressHydrationWarning />
      {slot && createPortal(<Assistant />, slot)}
    </>
  );
}

export default memo(Calculator);
