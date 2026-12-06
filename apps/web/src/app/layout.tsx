import type { Metadata } from "next";
import { IBM_Plex_Mono, Marck_Script, Golos_Text } from "next/font/google";
import { Splash } from "@/components/splash";
import { getCases } from "@/lib/cases";
import "./globals.css";

// один гротеск для заголовков и текста: хорошая кириллица, без засечек
const sans = Golos_Text({
  variable: "--font-sans-ui",
  // тяжелее 700 не грузим: font-extrabold и font-black не должны выглядеть жирными кляксами
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "cyrillic"],
});

const code = IBM_Plex_Mono({
  variable: "--font-code",
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "700"],
});

// рукописный — для записок
const note = Marck_Script({
  variable: "--font-note",
  subsets: ["latin", "cyrillic"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "LastCase — SQL detective game",
  description: "Раскрывай дела запросами к базе данных.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      // класс splash-on ставит скрипт заставки до гидрации
      suppressHydrationWarning
      className={`${sans.variable} ${code.variable} ${note.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <Splash cases={getCases().length} />
        {children}
      </body>
    </html>
  );
}
