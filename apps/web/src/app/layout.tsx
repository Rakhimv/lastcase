import type { Metadata } from "next";
import Link from "next/link";
import { IBM_Plex_Mono, Oswald } from "next/font/google";
import "./globals.css";

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin", "cyrillic"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "LastCase — SQL detective game",
  description: "Раскрывай дела запросами к базе данных.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${oswald.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-6xl items-baseline justify-between px-6 py-4">
            <Link href="/" className="font-display text-2xl uppercase tracking-[0.2em]">
              Last<span className="text-red">Case</span>
            </Link>
            <nav className="flex gap-6 text-sm uppercase tracking-widest text-ink-soft">
              <Link href="/cases" className="hover:text-ink">Дела</Link>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line">
          <div className="mx-auto max-w-6xl px-6 py-4 text-xs uppercase tracking-widest text-ink-soft">
            LastCase · SQL detective game
          </div>
        </footer>
      </body>
    </html>
  );
}
