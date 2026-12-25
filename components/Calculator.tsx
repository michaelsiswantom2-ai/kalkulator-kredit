'use client';

import { memo, useEffect, useState } from 'react';
import { calculatorMarkup } from '@/lib/calculator-markup';
import type { CalcState, Summary } from '@/lib/simulation';

declare global {
  interface Window {
    KreditCalc?: { getState(): CalcState; setState(s: CalcState): boolean; getSummary(): Summary };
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

// calculator.js memasang listener ke markup ini, jadi skrip dimuat sekali per pemasangan DOM.
function Calculator() {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve(); // StrictMode: biarkan efek pertama dibatalkan dulu
      if (cancelled) return;
      try {
        if (!('Chart' in window)) await loadScript('/vendor/chart.umd.js');
        if (!cancelled) await loadScript('/calculator.js');
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; delete window.KreditCalc; };
  }, []);

  return (
    <>
      {failed && <p className="load-error" role="alert">Kalkulator gagal dimuat. Periksa koneksi lalu muat ulang halaman.</p>}
      <div dangerouslySetInnerHTML={html} suppressHydrationWarning />
    </>
  );
}

export default memo(Calculator);
