import type { Metadata } from 'next';
import { idID } from '@clerk/localizations';
import { ClerkProvider } from '@clerk/nextjs';
import './calculator.css';
import './site.css';

export const metadata: Metadata = {
  title: 'Kalkulator Kredit Bank Indonesia',
  description: 'Simulasi KPR, KMK, kredit investasi, KUR, KKB dan KTA: angsuran, total bunga, DSR/DSCR, serta perbandingan skema anuitas, efektif dan flat.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <ClerkProvider localization={idID} signInUrl="/sign-in" signUpUrl="/sign-up" afterSignOutUrl="/">{children}</ClerkProvider>
      </body>
    </html>
  );
}
