import type { Metadata } from 'next';
import Link from 'next/link';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const sans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

export const metadata: Metadata = {
  title: 'Mockup Studio',
  description: 'Turn any website into clean device mockups.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-white font-sans text-zinc-900">
        <header className="border-b border-zinc-100">
          <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between px-6">
            <Link href="/" className="flex items-center gap-2 text-sm font-medium tracking-tight">
              <span className="inline-block h-3.5 w-3.5 rounded-[4px] bg-zinc-900" />
              Mockup Studio
            </Link>
            <nav className="text-sm text-zinc-500">
              <Link href="/" className="transition hover:text-zinc-900">
                Projects
              </Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
